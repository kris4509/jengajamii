from unittest.mock import patch

from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User


class AssistantApiTests(APITestCase):
    def setUp(self):
        self.citizen = User.objects.create_user(
            email='assistant-citizen@example.org',
            password='A-strong-password-42',
        )
        self.organisation = User.objects.create_user(
            email='assistant-org@example.org',
            password='A-strong-password-42',
            role=User.Role.ORGANISATION,
        )
        self.url = reverse('assistant:chat')

    def test_anonymous_requests_require_authentication(self):
        response = self.client.post(
            self.url,
            {'task': 'guidance', 'language': 'en', 'message': 'How do I report a road issue?'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_report_draft_rejects_unexpected_fields(self):
        self.client.force_authenticate(user=self.citizen)
        response = self.client.post(
            self.url,
            {
                'task': 'report_draft',
                'language': 'en',
                'message': 'A road is damaged.',
                'private_email': 'should-not-be-accepted@example.org',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_only_organisations_can_request_campaign_drafts(self):
        self.client.force_authenticate(user=self.citizen)
        response = self.client.post(
            self.url,
            {
                'task': 'campaign_draft',
                'language': 'en',
                'message': 'Draft a community clinic campaign.',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    @override_settings(LLM_API_KEY='', LLM_API_URL='')
    def test_unconfigured_provider_returns_service_unavailable(self):
        self.client.force_authenticate(user=self.citizen)
        response = self.client.post(
            self.url,
            {
                'task': 'guidance',
                'language': 'en',
                'message': 'How can I support a local initiative?',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(response.json()['detail'], 'The AI provider is not configured.')

    @patch('assistant.views.call_llm', return_value='Nyarisha hoja yako kwa lugha fupi.')
    def test_kiswahili_guidance_calls_provider_and_returns_result(self, call_llm):
        self.client.force_authenticate(user=self.citizen)
        response = self.client.post(
            self.url,
            {
                'task': 'guidance',
                'language': 'sw',
                'message': 'Nitaarijije tatizo la barabara?',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()['language'], 'sw')
        self.assertEqual(response.json()['response'], 'Nyarisha hoja yako kwa lugha fupi.')
        call_llm.assert_called_once()

    @patch('assistant.views.call_llm', side_effect=Exception('provider failure'))
    def test_unexpected_provider_failures_are_not_exposed(self, call_llm):
        del call_llm
        self.client.force_authenticate(user=self.organisation)
        response = self.client.post(
            self.url,
            {
                'task': 'campaign_draft',
                'language': 'en',
                'message': 'Draft a campaign for clean water.',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_502_BAD_GATEWAY)
        self.assertEqual(response.json()['detail'], 'The AI provider is unavailable.')
