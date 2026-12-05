from typing import cast

from django.urls import reverse
from rest_framework import status
from rest_framework.response import Response
from rest_framework.test import APIClient, APITestCase

from activity.models import AuditEvent, Notification
from accounts.models import User
from infrastructure.models import County

from .models import OrganisationProfile


def as_response(response: object) -> Response:
    return cast(Response, response)


def response_mapping(response: Response) -> dict[str, object]:
    if not isinstance(response.data, dict):
        raise AssertionError('Expected a JSON object in the response.')
    return cast(dict[str, object], response.data)


def response_list(response: Response) -> list[dict[str, object]]:
    if not isinstance(response.data, list):
        raise AssertionError('Expected a JSON list in the response.')
    return cast(list[dict[str, object]], response.data)


def nested_response_mapping(response: Response, key: str) -> dict[str, object]:
    value = response_mapping(response).get(key)
    if not isinstance(value, dict):
        raise AssertionError(f'Expected {key!r} to contain a JSON object.')
    return cast(dict[str, object], value)


def nested_response_value(response: Response, key: str, nested_key: str) -> object:
    return nested_response_mapping(response, key).get(nested_key)


class OrganisationApiTests(APITestCase):
    def setUp(self):
        self.applicant = User.objects.create_user(
            email='organisation-applicant@example.org',
            password='A-strong-password-42',
        )
        self.api_client = APIClient()
        self.api_client.force_authenticate(user=self.applicant)
        self.county = County.objects.create(code='047', name='Nairobi')
        self.application_url = reverse('organisations:application')
        self.review_list_url = reverse('organisations:review-list')
        self.application_data = {
            'name': 'Community Health Network',
            'registration_number': 'CHN-2026-01',
            'description': 'A community-led health support organisation.',
            'contact_email': 'contact@community-health.example',
            'contact_phone': '+254700000000',
            'website': 'https://community-health.example',
            'county': self.county.pk,
        }

    def create_profile(self, user, status_value, name):
        return OrganisationProfile.objects.create(
            user=user,
            name=name,
            registration_number=f'{name[:3].upper()}-2026',
            description=f'{name} works with local communities.',
            contact_email=f'{name.lower().replace(" ", "-")}@example.org',
            contact_phone='+254700000001',
            website='https://organisation.example',
            county=self.county,
            status=status_value,
        )

    def test_application_is_authenticated_pending_and_rejects_privileged_fields(self):
        anonymous_response = as_response(
            APIClient().post(
                self.application_url,
                self.application_data,
                format='json',
            )
        )
        missing_application = as_response(self.api_client.get(self.application_url))
        attempted_status_change = as_response(
            self.api_client.post(
                self.application_url,
                {**self.application_data, 'status': OrganisationProfile.Status.VERIFIED},
                format='json',
            )
        )

        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(missing_application.status_code, status.HTTP_200_OK)
        self.assertIsNone(response_mapping(missing_application)['application'])
        self.assertEqual(attempted_status_change.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(OrganisationProfile.objects.exists())

        response = as_response(
            self.api_client.post(
                self.application_url,
                self.application_data,
                format='json',
            )
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        profile = OrganisationProfile.objects.get(user=self.applicant)
        self.assertEqual(profile.status, OrganisationProfile.Status.PENDING)
        self.assertEqual(self.applicant.role, User.Role.CITIZEN)
        self.assertEqual(response_mapping(response)['registration_number'], 'CHN-2026-01')
        duplicate_response = as_response(
            self.api_client.post(
                self.application_url,
                self.application_data,
                format='json',
            )
        )
        self.assertEqual(duplicate_response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_applicant_can_read_and_update_only_their_own_application(self):
        profile = self.create_profile(
            self.applicant,
            OrganisationProfile.Status.PENDING,
            'Applicant Network',
        )
        other_applicant = User.objects.create_user(
            email='other-applicant@example.org',
            password='A-strong-password-42',
        )
        other_client = APIClient()
        other_client.force_authenticate(user=other_applicant)

        own_response = as_response(self.api_client.get(self.application_url))
        other_response = as_response(other_client.get(self.application_url))
        update_response = as_response(
            self.api_client.patch(
                self.application_url,
                {'description': 'Updated community services.'},
                format='json',
            )
        )
        other_update_response = as_response(
            other_client.patch(
                self.application_url,
                {'description': 'Attempted change.'},
                format='json',
            )
        )

        self.assertEqual(
            nested_response_value(own_response, 'application', 'id'),
            profile.pk,
        )
        self.assertIsNone(response_mapping(other_response)['application'])
        self.assertEqual(update_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response_mapping(update_response)['description'],
            'Updated community services.',
        )
        self.assertEqual(other_update_response.status_code, status.HTTP_404_NOT_FOUND)

    def test_only_administrators_can_review_and_only_pending_profiles_are_queued(self):
        pending_profile = self.create_profile(
            self.applicant,
            OrganisationProfile.Status.PENDING,
            'Pending Network',
        )
        self.create_profile(
            User.objects.create_user(
                email='verified-org@example.org',
                password='A-strong-password-42',
            ),
            OrganisationProfile.Status.VERIFIED,
            'Verified Network',
        )
        anonymous_response = as_response(APIClient().get(self.review_list_url))
        citizen_response = as_response(self.api_client.get(self.review_list_url))
        verifier = User.objects.create_user(
            email='organisation-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        verifier_client = APIClient()
        verifier_client.force_authenticate(user=verifier)
        verifier_response = as_response(verifier_client.get(self.review_list_url))
        administrator = User.objects.create_user(
            email='organisation-administrator@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )
        administrator_client = APIClient()
        administrator_client.force_authenticate(user=administrator)
        admin_response = as_response(administrator_client.get(self.review_list_url))

        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(citizen_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(verifier_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(admin_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [profile['id'] for profile in response_list(admin_response)],
            [pending_profile.pk],
        )

    def test_administrator_approval_promotes_account_and_only_verified_profiles_are_public(self):
        pending_profile = self.create_profile(
            self.applicant,
            OrganisationProfile.Status.PENDING,
            'Verified Community Network',
        )
        self.create_profile(
            User.objects.create_user(
                email='pending-org@example.org',
                password='A-strong-password-42',
            ),
            OrganisationProfile.Status.PENDING,
            'Pending Community Network',
        )
        self.create_profile(
            User.objects.create_user(
                email='rejected-org@example.org',
                password='A-strong-password-42',
            ),
            OrganisationProfile.Status.REJECTED,
            'Rejected Community Network',
        )
        administrator = User.objects.create_user(
            email='approval-administrator@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )
        self.api_client.force_authenticate(user=administrator)
        review_url = reverse(
            'organisations:review',
            args=(pending_profile.pk,),
        )

        response = as_response(
            self.api_client.patch(
                review_url,
                {'status': OrganisationProfile.Status.VERIFIED},
                format='json',
            )
        )
        self.applicant.refresh_from_db()
        public_response = as_response(APIClient().get(reverse('organisations:public-list')))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        review_result = response_mapping(response)
        self.assertEqual(pending_profile.pk, review_result['id'])
        self.assertEqual(review_result['status'], OrganisationProfile.Status.VERIFIED)
        self.assertEqual(review_result['review_note'], '')
        self.assertEqual(self.applicant.role, User.Role.ORGANISATION)
        notification = Notification.objects.get(recipient=self.applicant)
        self.assertEqual(notification.kind, Notification.Kind.ORGANISATION_REVIEW)
        self.assertIn('verified', notification.message)
        audit_event = AuditEvent.objects.get(
            entity_type=AuditEvent.EntityType.ORGANISATION_APPLICATION,
            entity_id=pending_profile.pk,
        )
        self.assertEqual(audit_event.actor, administrator)
        self.assertEqual(audit_event.details, {
            'from': OrganisationProfile.Status.PENDING,
            'to': OrganisationProfile.Status.VERIFIED,
        })
        self.assertEqual(public_response.status_code, status.HTTP_200_OK)
        public_profiles = response_list(public_response)
        self.assertEqual(len(public_profiles), 1)
        public_profile = public_profiles[0]
        self.assertEqual(public_profile['name'], 'Verified Community Network')
        self.assertNotIn('contact_email', public_profile)
        self.assertNotIn('contact_phone', public_profile)
        self.assertNotIn('registration_number', public_profile)
        self.assertNotIn('review_note', public_profile)
        self.api_client.force_authenticate(user=self.applicant)
        owner_update = as_response(
            self.api_client.patch(
                self.application_url,
                {'description': 'Attempted post-verification edit.'},
                format='json',
            )
        )
        self.assertEqual(owner_update.status_code, status.HTTP_403_FORBIDDEN)

    def test_rejection_requires_a_reason_and_applicant_can_resubmit(self):
        profile = self.create_profile(
            self.applicant,
            OrganisationProfile.Status.PENDING,
            'Rejected and Resubmitted Network',
        )
        administrator = User.objects.create_user(
            email='rejection-administrator@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )
        self.api_client.force_authenticate(user=administrator)
        review_url = reverse('organisations:review', args=(profile.pk,))
        missing_reason = as_response(
            self.api_client.patch(
                review_url,
                {'status': OrganisationProfile.Status.REJECTED},
                format='json',
            )
        )
        rejected = as_response(
            self.api_client.patch(
                review_url,
                {
                    'status': OrganisationProfile.Status.REJECTED,
                    'review_note': 'Please clarify the organisation registration.',
                },
                format='json',
            )
        )
        self.assertEqual(missing_reason.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(rejected.status_code, status.HTTP_200_OK)
        self.applicant.refresh_from_db()
        self.assertEqual(self.applicant.role, User.Role.CITIZEN)

        self.api_client.force_authenticate(user=self.applicant)
        empty_resubmission = as_response(
            self.api_client.patch(self.application_url, {}, format='json')
        )
        owner_response = as_response(self.api_client.get(self.application_url))
        self.assertEqual(empty_resubmission.status_code, status.HTTP_400_BAD_REQUEST)
        resubmitted = as_response(
            self.api_client.patch(
                self.application_url,
                {**self.application_data, 'name': 'Updated Community Network'},
                format='json',
            )
        )

        owner_application = nested_response_mapping(owner_response, 'application')
        self.assertEqual(
            owner_application['review_note'],
            'Please clarify the organisation registration.',
        )
        self.assertEqual(resubmitted.status_code, status.HTTP_200_OK)
        resubmitted_data = response_mapping(resubmitted)
        self.assertEqual(resubmitted_data['status'], OrganisationProfile.Status.PENDING)
        self.assertEqual(resubmitted_data['review_note'], '')
        profile.refresh_from_db()
        self.assertIsNone(profile.reviewed_by)
        self.assertIsNone(profile.reviewed_at)

    def test_application_creation_requires_csrf(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(self.applicant)
        csrf_response = as_response(client.get(reverse('accounts:csrf')))
        csrf_token = response_mapping(csrf_response)['csrfToken']

        rejected = as_response(
            client.post(
                self.application_url,
                self.application_data,
                format='json',
            )
        )
        accepted = as_response(
            client.post(
                self.application_url,
                self.application_data,
                format='json',
                HTTP_X_CSRFTOKEN=csrf_token,
            )
        )

        self.assertEqual(rejected.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(accepted.status_code, status.HTTP_201_CREATED)
