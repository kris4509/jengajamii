from typing import cast

from django.urls import reverse
from rest_framework import status
from rest_framework.response import Response
from rest_framework.test import APIClient, APITestCase

from accounts.models import User

from .models import AuditEvent, Notification


def as_response(response: object) -> Response:
    return cast(Response, response)


class ActivityApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            email='activity-owner@example.org',
            password='A-strong-password-42',
        )
        self.other_user = User.objects.create_user(
            email='other-activity-owner@example.org',
            password='A-strong-password-42',
        )
        self.administrator = User.objects.create_user(
            email='activity-admin@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )
        self.notification_url = reverse('activity:notifications')
        self.audit_url = reverse('activity:audit-events')

    def test_notifications_are_private_and_only_owner_can_mark_read(self):
        owned_notification = Notification.objects.create(
            recipient=self.owner,
            kind=Notification.Kind.REPORT_STATUS,
            title='Report updated',
            message='Your report status changed.',
        )
        Notification.objects.create(
            recipient=self.other_user,
            kind=Notification.Kind.CAMPAIGN_REVIEW,
            title='Campaign reviewed',
            message='Your campaign review is complete.',
        )
        owner_client = APIClient()
        owner_client.force_authenticate(user=self.owner)
        other_client = APIClient()
        other_client.force_authenticate(user=self.other_user)

        anonymous_list = as_response(APIClient().get(self.notification_url))
        owner_list = as_response(owner_client.get(self.notification_url))
        other_mark = as_response(
            other_client.patch(
                reverse('activity:notification-read', args=(owned_notification.pk,)),
                {},
                format='json',
            )
        )
        self.assertEqual(other_mark.status_code, status.HTTP_404_NOT_FOUND)
        self.assertIsNone(Notification.objects.get(pk=owned_notification.pk).read_at)
        owner_mark = as_response(
            owner_client.patch(
                reverse('activity:notification-read', args=(owned_notification.pk,)),
                {},
                format='json',
            )
        )

        self.assertEqual(anonymous_list.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(owner_list.status_code, status.HTTP_200_OK)
        if not isinstance(owner_list.data, list):
            raise AssertionError('Expected the notification list response to contain an array.')
        self.assertEqual(len(owner_list.data), 1)
        self.assertEqual(owner_list.data[0]['id'], owned_notification.pk)
        self.assertEqual(owner_mark.status_code, status.HTTP_200_OK)
        if not isinstance(owner_mark.data, dict):
            raise AssertionError('Expected the updated notification response to contain an object.')
        self.assertIsNotNone(owner_mark.data['read_at'])

    def test_audit_events_are_visible_only_to_administrators(self):
        AuditEvent.objects.create(
            actor=self.administrator,
            actor_email=self.administrator.email,
            action='campaign.reviewed',
            entity_type=AuditEvent.EntityType.CAMPAIGN,
            entity_id=42,
            summary='Campaign reviewed.',
            details={'from': 'pending', 'to': 'approved'},
        )
        citizen_client = APIClient()
        citizen_client.force_authenticate(user=self.owner)
        verifier = User.objects.create_user(
            email='activity-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        verifier_client = APIClient()
        verifier_client.force_authenticate(user=verifier)
        admin_client = APIClient()
        admin_client.force_authenticate(user=self.administrator)

        anonymous_response = as_response(APIClient().get(self.audit_url))
        citizen_response = as_response(citizen_client.get(self.audit_url))
        verifier_response = as_response(verifier_client.get(self.audit_url))
        admin_response = as_response(admin_client.get(self.audit_url))

        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(citizen_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(verifier_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(admin_response.status_code, status.HTTP_200_OK)
        if not isinstance(admin_response.data, list):
            raise AssertionError('Expected the audit event response to contain an array.')
        self.assertEqual(len(admin_response.data), 1)
        self.assertEqual(admin_response.data[0]['actor_email'], self.administrator.email)
