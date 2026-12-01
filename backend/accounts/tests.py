import json

from django.test import Client, TestCase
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
