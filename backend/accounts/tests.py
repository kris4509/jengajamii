import json
from urllib.parse import parse_qs, urlsplit

from django.test import Client, TestCase
from django.core import mail
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import User


class UserModelTests(TestCase):
    def test_create_user_normalizes_email_and_hashes_password(self):
        user = User.objects.create_user(
            email='Citizen@Example.ORG',
            password='A-strong-password-42',
        )

        self.assertEqual(user.email, 'citizen@example.org')
        self.assertTrue(user.check_password('A-strong-password-42'))
        self.assertEqual(user.role, User.Role.CITIZEN)

    def test_superuser_has_administrator_role(self):
        user = User.objects.create_superuser(
            email='admin@example.org',
            password='A-strong-password-42',
        )

        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertEqual(user.role, User.Role.ADMINISTRATOR)


class AuthenticationApiTests(APITestCase):
    def test_registration_creates_citizen_and_never_accepts_role(self):
        response = self.client.post(
            reverse('accounts:register'),
            {
                'email': 'new@example.org',
                'first_name': 'New',
                'last_name': 'Citizen',
                'password': 'A-strong-password-42',
                'password_confirm': 'A-strong-password-42',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(email='new@example.org')
        self.assertEqual(user.role, User.Role.CITIZEN)
        self.assertTrue(user.check_password('A-strong-password-42'))
        self.assertNotIn('password', response.json())

        elevated_response = self.client.post(
            reverse('accounts:register'),
            {
                'email': 'attacker@example.org',
                'first_name': 'Unauthorised',
                'last_name': 'Role',
                'password': 'A-strong-password-42',
                'password_confirm': 'A-strong-password-42',
                'role': User.Role.ADMINISTRATOR,
            },
            format='json',
        )
        self.assertEqual(elevated_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(email='attacker@example.org').exists())

    def test_registration_rejects_mismatched_passwords(self):
        response = self.client.post(
            reverse('accounts:register'),
            {
                'email': 'new@example.org',
                'first_name': 'New',
                'last_name': 'Citizen',
                'password': 'A-strong-password-42',
                'password_confirm': 'Another-password-42',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(email='new@example.org').exists())

    def test_current_user_requires_authentication_and_login_returns_own_profile(self):
        user = User.objects.create_user(
            email='citizen@example.org',
            password='A-strong-password-42',
            first_name='Amina',
        )

        anonymous_response = self.client.get(reverse('accounts:me'))
        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)

        login_response = self.client.post(
            reverse('accounts:login'),
            {'email': user.email, 'password': 'A-strong-password-42'},
            format='json',
        )
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)

        profile_response = self.client.get(reverse('accounts:me'))
        self.assertEqual(profile_response.status_code, status.HTTP_200_OK)
        self.assertEqual(profile_response.json()['email'], user.email)
        self.assertEqual(profile_response.json()['role'], User.Role.CITIZEN)

    def test_invalid_login_uses_generic_error(self):
        response = self.client.post(
            reverse('accounts:login'),
            {'email': 'missing@example.org', 'password': 'wrong-password'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.json()['detail'], 'Invalid email or password.')

    def test_logout_ends_session(self):
        user = User.objects.create_user(
            email='citizen@example.org',
            password='A-strong-password-42',
        )
        self.client.force_login(user)

        logout_response = self.client.post(reverse('accounts:logout'))
        self.assertEqual(logout_response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(
            self.client.get(reverse('accounts:me')).status_code,
            status.HTTP_403_FORBIDDEN,
        )


class AuthenticationCsrfTests(TestCase):
    def test_registration_requires_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        csrf_response = client.get(reverse('accounts:csrf'))
        csrf_token = csrf_response.json()['csrfToken']
        registration_data = {
            'email': 'csrf@example.org',
            'first_name': 'Protected',
            'last_name': 'Citizen',
            'password': 'A-strong-password-42',
            'password_confirm': 'A-strong-password-42',
        }

        rejected = client.post(
            reverse('accounts:register'),
            data=json.dumps(registration_data),
            content_type='application/json',
        )
        self.assertEqual(rejected.status_code, status.HTTP_403_FORBIDDEN)

        accepted = client.post(
            reverse('accounts:register'),
            data=json.dumps(registration_data),
            content_type='application/json',
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(accepted.status_code, status.HTTP_201_CREATED)

    def test_login_requires_csrf_token(self):
        user = User.objects.create_user(
            email='csrf-login@example.org',
            password='A-strong-password-42',
        )
        client = Client(enforce_csrf_checks=True)
        csrf_response = client.get(reverse('accounts:csrf'))
        csrf_token = csrf_response.json()['csrfToken']
        login_data = json.dumps({'email': user.email, 'password': 'A-strong-password-42'})

        rejected = client.post(
            reverse('accounts:login'),
            data=login_data,
            content_type='application/json',
        )
        self.assertEqual(rejected.status_code, status.HTTP_403_FORBIDDEN)

        accepted = client.post(
            reverse('accounts:login'),
            data=login_data,
            content_type='application/json',
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(accepted.status_code, status.HTTP_200_OK)

    def test_logout_requires_csrf_token(self):
        user = User.objects.create_user(
            email='csrf-logout@example.org',
            password='A-strong-password-42',
        )
        client = Client(enforce_csrf_checks=True)
        client.force_login(user)
        csrf_response = client.get(reverse('accounts:csrf'))
        csrf_token = csrf_response.json()['csrfToken']

        rejected = client.post(reverse('accounts:logout'))
        self.assertEqual(rejected.status_code, status.HTTP_403_FORBIDDEN)

        accepted = client.post(
            reverse('accounts:logout'),
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(accepted.status_code, status.HTTP_204_NO_CONTENT)

    def test_password_reset_endpoints_require_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        csrf_response = client.get(reverse('accounts:csrf'))
        csrf_token = csrf_response.json()['csrfToken']

        reset_request_data = json.dumps({'email': 'unknown@example.org'})
        rejected_request = client.post(
            reverse('accounts:password-reset'),
            data=reset_request_data,
            content_type='application/json',
        )
        self.assertEqual(rejected_request.status_code, status.HTTP_403_FORBIDDEN)

        accepted_request = client.post(
            reverse('accounts:password-reset'),
            data=reset_request_data,
            content_type='application/json',
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(accepted_request.status_code, status.HTTP_200_OK)

        reset_confirm_data = json.dumps(
            {
                'uid': 'invalid',
                'token': 'invalid',
                'password': 'New-strong-password-2026',
                'password_confirm': 'New-strong-password-2026',
            }
        )
        rejected_confirm = client.post(
            reverse('accounts:password-reset-confirm'),
            data=reset_confirm_data,
            content_type='application/json',
        )
        self.assertEqual(rejected_confirm.status_code, status.HTTP_403_FORBIDDEN)


@override_settings(
    FRONTEND_URL='https://jengajamii.example',
    MAILERS={'default': {'BACKEND': 'django.core.mail.backends.locmem.EmailBackend'}},
)
class PasswordRecoveryApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email='recovery@example.org',
            password='Old-strong-password-42',
        )

    def test_password_reset_is_non_enumerating_and_token_is_single_use(self):
        existing_response = self.client.post(
            reverse('accounts:password-reset'),
            {'email': self.user.email},
            format='json',
        )
        unknown_response = self.client.post(
            reverse('accounts:password-reset'),
            {'email': 'unknown@example.org'},
            format='json',
        )

        self.assertEqual(existing_response.status_code, status.HTTP_200_OK)
        self.assertEqual(existing_response.json(), unknown_response.json())
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, [self.user.email])

        reset_link = next(
            part for part in mail.outbox[0].body.split() if part.startswith('https://')
        )
        self.assertEqual(urlsplit(reset_link).netloc, 'jengajamii.example')
        query = parse_qs(urlsplit(reset_link).query)
        reset_data = {
            'uid': query['uid'][0],
            'token': query['token'][0],
            'password': 'New-strong-password-2026',
            'password_confirm': 'New-strong-password-2026',
        }

        reset_response = self.client.post(
            reverse('accounts:password-reset-confirm'),
            reset_data,
            format='json',
        )
        self.assertEqual(reset_response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('New-strong-password-2026'))
        self.assertFalse(self.user.check_password('Old-strong-password-42'))

        replay_response = self.client.post(
            reverse('accounts:password-reset-confirm'),
            reset_data,
            format='json',
        )
        self.assertEqual(replay_response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_password_reset_rejects_mismatched_passwords_and_invalid_tokens(self):
        mismatch_response = self.client.post(
            reverse('accounts:password-reset-confirm'),
            {
                'uid': 'not-a-real-user',
                'token': 'invalid',
                'password': 'New-strong-password-2026',
                'password_confirm': 'Different-password-2026',
            },
            format='json',
        )
        self.assertEqual(mismatch_response.status_code, status.HTTP_400_BAD_REQUEST)

        invalid_response = self.client.post(
            reverse('accounts:password-reset-confirm'),
            {
                'uid': 'not-a-real-user',
                'token': 'invalid',
                'password': 'New-strong-password-2026',
                'password_confirm': 'New-strong-password-2026',
            },
            format='json',
        )
        self.assertEqual(invalid_response.status_code, status.HTTP_400_BAD_REQUEST)


class ProfileUpdateApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email='profile@example.org',
            password='A-strong-password-42',
            first_name='Initial',
            last_name='Citizen',
        )
        self.client.force_login(self.user)

    def test_authenticated_user_can_update_profile_fields(self):
        response = self.client.patch(
            reverse('accounts:me'),
            {
                'first_name': 'Updated',
                'last_name': 'Name',
                'phone_number': '+254700000000',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, 'Updated')
        self.assertEqual(self.user.last_name, 'Name')
        self.assertEqual(self.user.phone_number, '+254700000000')
        self.assertEqual(response.json()['email'], self.user.email)

    def test_profile_update_rejects_email_and_role_changes(self):
        response = self.client.patch(
            reverse('accounts:me'),
            {
                'email': 'changed@example.org',
                'role': User.Role.ADMINISTRATOR,
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, 'profile@example.org')
        self.assertEqual(self.user.role, User.Role.CITIZEN)

    def test_profile_update_requires_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        csrf_response = client.get(reverse('accounts:csrf'))
        csrf_token = csrf_response.json()['csrfToken']
        profile_data = json.dumps({'first_name': 'Updated'})

        rejected = client.patch(
            reverse('accounts:me'),
            data=profile_data,
            content_type='application/json',
        )
        self.assertEqual(rejected.status_code, status.HTTP_403_FORBIDDEN)

        accepted = client.patch(
            reverse('accounts:me'),
            data=profile_data,
            content_type='application/json',
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(accepted.status_code, status.HTTP_200_OK)


class Phase9SecurityAndRegressionTests(APITestCase):
    def test_non_mapping_payloads_return_bad_request_instead_of_server_error(self):
        admin = User.objects.create_superuser(
            email='qa-admin@example.org',
            password='StrongPassword!2026',
        )
        citizen = User.objects.create_user(
            email='qa-citizen@example.org',
            password='StrongPassword!2026',
            first_name='Grace',
            last_name='Wanjiku',
        )

        for payload in ([], 123):
            register_response = self.client.post(
                reverse('accounts:register'),
                payload,
                format='json',
            )
            self.assertEqual(register_response.status_code, status.HTTP_400_BAD_REQUEST)

        self.client.force_authenticate(user=citizen)
        for url in (
            reverse('accounts:me'),
        ):
            response = self.client.patch(url, ['unexpected'], format='json')
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        for url in (
            reverse('infrastructure:report-list'),
            reverse('organisations:application'),
        ):
            response = self.client.post(url, ['unexpected'], format='json')
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.client.force_authenticate(user=admin)
        campaign_review_response = self.client.patch(
            reverse('campaigns:review', args=[999999]),
            ['unexpected'],
            format='json',
        )
        self.assertIn(
            campaign_review_response.status_code,
            (status.HTTP_400_BAD_REQUEST, status.HTTP_404_NOT_FOUND),
        )

    def test_password_reset_confirm_enforces_user_attribute_similarity(self):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode

        user = User.objects.create_user(
            email='wanjiku.muthoni@example.org',
            password='StrongPassword!2026',
            first_name='Wanjiku',
            last_name='Muthoni',
        )
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)

        response = self.client.post(
            reverse('accounts:password-reset-confirm'),
            {
                'uid': uid,
                'token': token,
                'password': 'wanjiku.muthoni@example.org',
                'password_confirm': 'wanjiku.muthoni@example.org',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.json())
        user.refresh_from_db()
        self.assertTrue(user.check_password('StrongPassword!2026'))
