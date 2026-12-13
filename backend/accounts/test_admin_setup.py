import os
from io import StringIO
from unittest import mock

from django.core.cache import cache
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework.throttling import ScopedRateThrottle

from .models import User

STRONG = 'A-strong-password-42'


def run_create_admin(*args, env=None):
    out = StringIO()
    clean_env = {
        key: value
        for key, value in os.environ.items()
        if not key.startswith('JENGAJAMII_ADMIN_')
    }
    clean_env.update(env or {})
    with mock.patch.dict(os.environ, clean_env, clear=True):
        call_command('create_admin', *args, stdout=out)
    return out.getvalue()


def extract_generated_password(output):
    lines = output.splitlines()
    marker = next(i for i, line in enumerate(lines) if 'TEMPORARY PASSWORD' in line)
    return lines[marker + 1].strip()


class RoleStructureTests(TestCase):
    def test_field_verifier_is_not_an_available_role(self):
        self.assertEqual(
            set(User.Role.values),
            {'citizen', 'organisation', 'administrator'},
        )


class CreateAdminCommandTests(TestCase):
    def test_generates_temporary_password_and_forces_change(self):
        output = run_create_admin('--email', 'Boss@Example.org')

        user = User.objects.get(email='boss@example.org')
        self.assertEqual(user.role, User.Role.ADMINISTRATOR)
        self.assertTrue(user.is_staff and user.is_superuser and user.is_active)
        self.assertTrue(user.must_change_password)
        self.assertIn('/login', output)
        password = extract_generated_password(output)
        self.assertTrue(user.check_password(password))
        self.assertNotEqual(user.password, password)  # stored hashed
        self.assertEqual(output.count(password), 1)  # shown exactly once

    def test_environment_password_is_used_but_never_printed(self):
        output = run_create_admin(
            env={
                'JENGAJAMII_ADMIN_EMAIL': 'env-admin@example.org',
                'JENGAJAMII_ADMIN_PASSWORD': STRONG,
            },
        )

        user = User.objects.get(email='env-admin@example.org')
        self.assertTrue(user.check_password(STRONG))
        self.assertFalse(user.must_change_password)
        self.assertNotIn(STRONG, output)
        self.assertNotIn('TEMPORARY PASSWORD', output)

    def test_require_password_change_flag_applies_to_supplied_password(self):
        run_create_admin(
            '--email', 'flag@example.org', '--require-password-change',
            env={'JENGAJAMII_ADMIN_PASSWORD': STRONG},
        )
        self.assertTrue(User.objects.get(email='flag@example.org').must_change_password)

    def test_weak_supplied_password_is_rejected_and_nothing_is_created(self):
        with self.assertRaises(CommandError):
            run_create_admin(
                '--email', 'weak@example.org',
                env={'JENGAJAMII_ADMIN_PASSWORD': 'password'},
            )
        self.assertFalse(User.objects.filter(email='weak@example.org').exists())

    def test_email_is_required(self):
        with self.assertRaises(CommandError):
            run_create_admin()

    def test_existing_citizen_is_not_promoted_without_explicit_flag(self):
        citizen = User.objects.create_user(email='citizen@example.org', password=STRONG)

        with self.assertRaises(CommandError):
            run_create_admin('--email', 'citizen@example.org')
        citizen.refresh_from_db()
        self.assertEqual(citizen.role, User.Role.CITIZEN)
        self.assertFalse(citizen.is_superuser)

        run_create_admin('--email', 'citizen@example.org', '--promote')
        citizen.refresh_from_db()
        self.assertEqual(citizen.role, User.Role.ADMINISTRATOR)
        self.assertTrue(citizen.is_staff and citizen.is_superuser)
        self.assertTrue(citizen.check_password(STRONG))  # password untouched

    def test_rerunning_for_existing_administrator_changes_nothing(self):
        run_create_admin('--email', 'again@example.org', env={'JENGAJAMII_ADMIN_PASSWORD': STRONG})
        output = run_create_admin('--email', 'again@example.org')

        self.assertIn('already exists', output)
        self.assertTrue(User.objects.get(email='again@example.org').check_password(STRONG))

    def test_reset_password_recovers_an_administrator(self):
        run_create_admin('--email', 'recover@example.org', env={'JENGAJAMII_ADMIN_PASSWORD': STRONG})

        output = run_create_admin('--email', 'recover@example.org', '--reset-password')

        user = User.objects.get(email='recover@example.org')
        new_password = extract_generated_password(output)
        self.assertFalse(user.check_password(STRONG))
        self.assertTrue(user.check_password(new_password))
        self.assertTrue(user.must_change_password)

    def test_reset_password_does_not_silently_promote_other_roles(self):
        User.objects.create_user(email='org@example.org', password=STRONG, role=User.Role.ORGANISATION)
        with self.assertRaises(CommandError):
            run_create_admin('--email', 'org@example.org', '--reset-password')
        self.assertEqual(User.objects.get(email='org@example.org').role, User.Role.ORGANISATION)


class ChangePasswordTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            email='temp@example.org',
            password='Temporary-pass-1',
            role=User.Role.ADMINISTRATOR,
            is_staff=True,
            is_superuser=True,
            must_change_password=True,
        )
        self.client = APIClient()
        self.client.force_login(self.user)
        self.url = reverse('accounts:change-password')
        self.valid = {
            'current_password': 'Temporary-pass-1',
            'new_password': 'Brand-new-passphrase-9',
            'new_password_confirm': 'Brand-new-passphrase-9',
        }

    def test_user_with_temporary_password_is_blocked_from_everything_else(self):
        blocked = self.client.get('/api/v1/infrastructure/categories/')
        admin_site = self.client.get('/admin/')
        me = self.client.get(reverse('accounts:me'))

        self.assertEqual(blocked.status_code, 403)
        self.assertEqual(blocked.json()['code'], 'password_change_required')
        self.assertEqual(admin_site.status_code, 403)
        self.assertEqual(me.status_code, 200)
        self.assertTrue(me.json()['must_change_password'])

    def test_successful_change_unblocks_account_and_keeps_session(self):
        response = self.client.post(self.url, self.valid, format='json')

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()['must_change_password'])
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('Brand-new-passphrase-9'))
        self.assertFalse(self.user.must_change_password)
        self.assertEqual(self.client.get('/api/v1/infrastructure/categories/').status_code, 200)
        self.assertEqual(self.client.get(reverse('accounts:me')).status_code, 200)

    def test_invalid_changes_are_rejected(self):
        cases = {
            'current_password': {**self.valid, 'current_password': 'Wrong-password-1'},
            'new_password_confirm': {**self.valid, 'new_password_confirm': 'Different-pass-77'},
            'weak': {**self.valid, 'new_password': 'short', 'new_password_confirm': 'short'},
            'same': {
                **self.valid,
                'new_password': 'Temporary-pass-1',
                'new_password_confirm': 'Temporary-pass-1',
            },
            'unexpected_field': {**self.valid, 'role': 'administrator'},
        }
        for name, payload in cases.items():
            with self.subTest(name):
                self.assertEqual(self.client.post(self.url, payload, format='json').status_code, 400)
        self.user.refresh_from_db()
        self.assertTrue(self.user.must_change_password)

    def test_anonymous_users_cannot_change_passwords(self):
        response = APIClient().post(self.url, self.valid, format='json')
        self.assertIn(response.status_code, (401, 403))


class LoginThrottleTests(TestCase):
    def test_repeated_login_attempts_are_rate_limited(self):
        cache.clear()
        User.objects.create_user(email='throttle@example.org', password=STRONG)
        client = APIClient()
        payload = {'email': 'throttle@example.org', 'password': 'wrong-password-123'}

        with mock.patch.dict(ScopedRateThrottle.THROTTLE_RATES, {'auth': '3/min'}):
            statuses = [
                client.post(reverse('accounts:login'), payload, format='json').status_code
                for _ in range(5)
            ]
        cache.clear()

        self.assertEqual(statuses[:3], [400, 400, 400])
        self.assertEqual(statuses[3:], [429, 429])


class RoleBoundaryTests(TestCase):
    """Administrator-only endpoints must reject every other role at the API level."""

    ADMIN_ONLY = (
        ('GET', 'infrastructure:moderation-report-list'),
        ('GET', 'organisations:review-list'),
        ('GET', 'campaigns:review-list'),
        ('GET', 'activity:audit-events'),
    )

    def test_only_administrators_reach_admin_endpoints(self):
        users = {
            'citizen': User.objects.create_user(email='c@example.org', password=STRONG),
            'organisation': User.objects.create_user(
                email='o@example.org', password=STRONG, role=User.Role.ORGANISATION
            ),
            'administrator': User.objects.create_user(
                email='a@example.org', password=STRONG, role=User.Role.ADMINISTRATOR
            ),
        }
        for label, user in [('anonymous', None), *users.items()]:
            client = APIClient()
            if user:
                client.force_login(user)
            for _method, name in self.ADMIN_ONLY:
                with self.subTest(role=label, endpoint=name):
                    status_code = client.get(reverse(name)).status_code
                    if label == 'administrator':
                        self.assertEqual(status_code, 200)
                    else:
                        self.assertIn(status_code, (401, 403))

    def test_public_registration_cannot_choose_a_role(self):
        for role in ('administrator', 'organisation'):
            with self.subTest(role=role):
                response = APIClient().post(
                    reverse('accounts:register'),
                    {
                        'email': f'{role}@example.org',
                        'first_name': 'Try',
                        'last_name': 'Escalate',
                        'password': STRONG,
                        'password_confirm': STRONG,
                        'role': role,
                    },
                    format='json',
                )
                self.assertEqual(response.status_code, 400)
                self.assertFalse(User.objects.filter(email=f'{role}@example.org').exists())

    def test_profile_update_cannot_change_role_or_password_flag(self):
        user = User.objects.create_user(email='self@example.org', password=STRONG)
        client = APIClient()
        client.force_login(user)

        for payload in ({'role': 'administrator'}, {'must_change_password': False}, {'is_staff': True}):
            with self.subTest(payload=payload):
                self.assertEqual(client.patch(reverse('accounts:me'), payload, format='json').status_code, 400)
        user.refresh_from_db()
        self.assertEqual(user.role, User.Role.CITIZEN)
        self.assertFalse(user.is_staff)
