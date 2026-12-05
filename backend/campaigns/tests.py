from decimal import Decimal
from typing import cast

from django.urls import reverse
from rest_framework import status
from rest_framework.response import Response
from rest_framework.test import APIClient, APITestCase

from activity.models import AuditEvent, Notification
from accounts.models import User
from infrastructure.models import County
from organisations.models import OrganisationProfile

from .models import Campaign, CampaignCategory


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


class CampaignApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            email='verified-campaign-owner@example.org',
            password='A-strong-password-42',
            role=User.Role.ORGANISATION,
        )
        self.organisation = OrganisationProfile.objects.create(
            user=self.owner,
            name='Community Action Network',
            registration_number='CAN-2026',
            description='A verified community organisation.',
            contact_email='contact@community-action.example',
            contact_phone='+254700000000',
            status=OrganisationProfile.Status.VERIFIED,
        )
        self.county = County.objects.create(code='047', name='Nairobi')
        self.category = CampaignCategory.objects.create(
            name='Community health',
            description='Community health projects.',
        )
        CampaignCategory.objects.create(
            name='Inactive category',
            is_active=False,
        )
        self.api_client = APIClient()
        self.api_client.force_authenticate(user=self.owner)
        self.my_campaigns_url = reverse('campaigns:mine')
        self.review_queue_url = reverse('campaigns:review-list')
        self.public_list_url = reverse('campaigns:public-list')
        self.input_data = {
            'title': 'Community clinic supplies',
            'summary': 'Support essential supplies for the local clinic.',
            'description': 'The community clinic needs support to continue its services.',
            'category': self.category.pk,
            'county': self.county.pk,
            'target_amount': '25000.00',
            'non_cash_needs': 'First-aid kits and volunteer medical support.',
        }

    def create_campaign(self, status_value=Campaign.Status.DRAFT):
        return Campaign.objects.create(
            organisation=self.organisation,
            category=self.category,
            county=self.county,
            title='Community clinic supplies',
            summary='Support essential supplies for the local clinic.',
            description='The community clinic needs support to continue its services.',
            target_amount=Decimal('25000.00'),
            non_cash_needs='First-aid kits and volunteer medical support.',
            status=status_value,
        )

    def make_administrator(self):
        return User.objects.create_user(
            email='campaign-administrator@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )

    def test_only_verified_organisations_can_create_and_campaign_fields_cannot_escalate(self):
        anonymous_response = as_response(
            APIClient().post(self.my_campaigns_url, self.input_data, format='json')
        )
        citizen = User.objects.create_user(
            email='campaign-citizen@example.org',
            password='A-strong-password-42',
        )
        citizen_client = APIClient()
        citizen_client.force_authenticate(user=citizen)
        citizen_response = as_response(
            citizen_client.post(self.my_campaigns_url, self.input_data, format='json')
        )
        unverified_user = User.objects.create_user(
            email='unverified-campaign-owner@example.org',
            password='A-strong-password-42',
            role=User.Role.ORGANISATION,
        )
        OrganisationProfile.objects.create(
            user=unverified_user,
            name='Unverified Organisation',
            description='Awaiting verification.',
            contact_email='unverified@example.org',
            contact_phone='+254700000001',
            status=OrganisationProfile.Status.PENDING,
        )
        unverified_client = APIClient()
        unverified_client.force_authenticate(user=unverified_user)
        unverified_response = as_response(
            unverified_client.post(self.my_campaigns_url, self.input_data, format='json')
        )
        escalated_response = as_response(
            self.api_client.post(
                self.my_campaigns_url,
                {**self.input_data, 'status': Campaign.Status.APPROVED},
                format='json',
            )
        )

        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(citizen_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(unverified_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(escalated_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Campaign.objects.exists())

        response = as_response(
            self.api_client.post(self.my_campaigns_url, self.input_data, format='json')
        )
        categories_response = as_response(APIClient().get(reverse('campaigns:categories')))

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response_mapping(response)['status'], Campaign.Status.DRAFT)
        self.assertEqual(response_mapping(response)['target_amount'], '25000.00')
        self.assertEqual(
            [category['name'] for category in response_list(categories_response)],
            ['Community health'],
        )
        self.assertFalse(response_list(as_response(APIClient().get(self.public_list_url))))

    def test_campaign_needs_a_monetary_target_or_a_non_cash_request(self):
        missing_need = as_response(
            self.api_client.post(
                self.my_campaigns_url,
                {**self.input_data, 'target_amount': None, 'non_cash_needs': ''},
                format='json',
            )
        )
        zero_target = as_response(
            self.api_client.post(
                self.my_campaigns_url,
                {**self.input_data, 'target_amount': '0.00', 'non_cash_needs': ''},
                format='json',
            )
        )
        non_cash_only = as_response(
            self.api_client.post(
                self.my_campaigns_url,
                {**self.input_data, 'target_amount': None},
                format='json',
            )
        )

        self.assertEqual(missing_need.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(zero_target.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(non_cash_only.status_code, status.HTTP_201_CREATED)
        self.assertIsNone(Campaign.objects.get().target_amount)

    def test_owners_only_see_their_campaigns_and_cannot_edit_during_review(self):
        campaign = self.create_campaign()
        submitted = as_response(
            self.api_client.post(reverse('campaigns:submit', args=(campaign.pk,)))
        )
        edit_while_pending = as_response(
            self.api_client.patch(
                reverse('campaigns:mine-detail', args=(campaign.pk,)),
                {'summary': 'Try to change during review.'},
                format='json',
            )
        )
        other_owner = User.objects.create_user(
            email='other-campaign-owner@example.org',
            password='A-strong-password-42',
            role=User.Role.ORGANISATION,
        )
        OrganisationProfile.objects.create(
            user=other_owner,
            name='Other Verified Organisation',
            description='Another verified organisation.',
            contact_email='other@example.org',
            contact_phone='+254700000002',
            status=OrganisationProfile.Status.VERIFIED,
        )
        other_client = APIClient()
        other_client.force_authenticate(user=other_owner)
        other_list = as_response(other_client.get(self.my_campaigns_url))
        other_edit = as_response(
            other_client.patch(
                reverse('campaigns:mine-detail', args=(campaign.pk,)),
                {'summary': 'Attempted cross-owner edit.'},
                format='json',
            )
        )

        self.assertEqual(submitted.status_code, status.HTTP_200_OK)
        self.assertEqual(response_mapping(submitted)['status'], Campaign.Status.PENDING)
        self.assertEqual(edit_while_pending.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response_list(other_list), [])
        self.assertEqual(other_edit.status_code, status.HTTP_404_NOT_FOUND)

    def test_only_administrators_can_approve_and_public_responses_omit_private_data(self):
        campaign = self.create_campaign(Campaign.Status.PENDING)
        administrator = self.make_administrator()
        self.api_client.force_authenticate(user=administrator)
        review_url = reverse('campaigns:review', args=(campaign.pk,))
        approved = as_response(
            self.api_client.patch(
                review_url,
                {'status': Campaign.Status.APPROVED},
                format='json',
            )
        )
        public_list = as_response(APIClient().get(self.public_list_url))
        public_detail = as_response(
            APIClient().get(reverse('campaigns:public-detail', args=(campaign.pk,)))
        )

        self.assertEqual(approved.status_code, status.HTTP_200_OK)
        self.assertEqual(response_mapping(approved)['review_note'], '')
        notification = Notification.objects.get(recipient=self.owner)
        self.assertEqual(notification.kind, Notification.Kind.CAMPAIGN_REVIEW)
        self.assertIn('approved', notification.message)
        audit_event = AuditEvent.objects.get(
            entity_type=AuditEvent.EntityType.CAMPAIGN,
            entity_id=campaign.pk,
        )
        self.assertEqual(audit_event.actor, administrator)
        self.assertEqual(len(response_list(public_list)), 1)
        self.assertEqual(public_detail.status_code, status.HTTP_200_OK)
        public_campaign = response_mapping(public_detail)
        self.assertEqual(public_campaign['organisation_name'], self.organisation.name)
        self.assertEqual(public_campaign['target_amount'], '25000.00')
        self.assertNotIn('organisation_email', public_campaign)
        self.assertNotIn('review_note', public_campaign)
        self.assertNotIn('contact_email', public_campaign)
        self.assertNotIn('contact_phone', public_campaign)
        self.assertNotIn('registration_number', public_campaign)

        verifier = User.objects.create_user(
            email='campaign-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        verifier_client = APIClient()
        verifier_client.force_authenticate(user=verifier)
        verifier_queue = as_response(verifier_client.get(self.review_queue_url))
        self.assertEqual(verifier_queue.status_code, status.HTTP_403_FORBIDDEN)

    def test_rejection_requires_feedback_and_owner_must_resubmit_edited_campaign(self):
        campaign = self.create_campaign(Campaign.Status.PENDING)
        administrator = self.make_administrator()
        self.api_client.force_authenticate(user=administrator)
        review_url = reverse('campaigns:review', args=(campaign.pk,))
        missing_reason = as_response(
            self.api_client.patch(
                review_url,
                {'status': Campaign.Status.REJECTED},
                format='json',
            )
        )
        rejected = as_response(
            self.api_client.patch(
                review_url,
                {
                    'status': Campaign.Status.REJECTED,
                    'review_note': 'Please clarify the intended use of the requested supplies.',
                },
                format='json',
            )
        )
        self.api_client.force_authenticate(user=self.owner)
        owner_campaigns = as_response(self.api_client.get(self.my_campaigns_url))
        owner_edit = as_response(
            self.api_client.patch(
                reverse('campaigns:mine-detail', args=(campaign.pk,)),
                {
                    'summary': 'Clarified community clinic supplies.',
                    'non_cash_needs': 'Kits for the clinic and volunteer medical support.',
                },
                format='json',
            )
        )
        public_list = as_response(APIClient().get(self.public_list_url))

        self.assertEqual(missing_reason.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(rejected.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response_list(owner_campaigns)[0]['review_note'],
            'Please clarify the intended use of the requested supplies.',
        )
        self.assertEqual(owner_edit.status_code, status.HTTP_200_OK)
        self.assertEqual(response_mapping(owner_edit)['status'], Campaign.Status.DRAFT)
        self.assertEqual(response_mapping(owner_edit)['review_note'], '')
        self.assertIsNone(response_mapping(owner_edit)['submitted_at'])
        self.assertEqual(response_list(public_list), [])

    def test_editing_an_approved_campaign_hides_it_until_approval_again(self):
        campaign = self.create_campaign(Campaign.Status.PENDING)
        administrator = self.make_administrator()
        self.api_client.force_authenticate(user=administrator)
        review_url = reverse('campaigns:review', args=(campaign.pk,))
        approved = as_response(
            self.api_client.patch(
                review_url,
                {'status': Campaign.Status.APPROVED},
                format='json',
            )
        )
        self.api_client.force_authenticate(user=self.owner)
        updated = as_response(
            self.api_client.patch(
                reverse('campaigns:mine-detail', args=(campaign.pk,)),
                {'summary': 'The clinic supply need has been updated.'},
                format='json',
            )
        )
        hidden_list = as_response(APIClient().get(self.public_list_url))
        resubmitted = as_response(
            self.api_client.post(reverse('campaigns:submit', args=(campaign.pk,)))
        )
        self.api_client.force_authenticate(user=administrator)
        reapproved = as_response(
            self.api_client.patch(
                review_url,
                {'status': Campaign.Status.APPROVED},
                format='json',
            )
        )
        public_list = as_response(APIClient().get(self.public_list_url))

        self.assertEqual(approved.status_code, status.HTTP_200_OK)
        self.assertEqual(response_mapping(updated)['status'], Campaign.Status.DRAFT)
        self.assertEqual(response_list(hidden_list), [])
        self.assertEqual(response_mapping(resubmitted)['status'], Campaign.Status.PENDING)
        self.assertEqual(reapproved.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response_list(public_list)), 1)

    def test_campaign_submission_and_review_require_csrf(self):
        session_client = APIClient(enforce_csrf_checks=True)
        session_client.force_login(self.owner)
        csrf_response = as_response(session_client.get(reverse('accounts:csrf')))
        csrf_token = response_mapping(csrf_response)['csrfToken']
        rejected_create = as_response(
            session_client.post(self.my_campaigns_url, self.input_data, format='json')
        )
        created = as_response(
            session_client.post(
                self.my_campaigns_url,
                self.input_data,
                format='json',
                HTTP_X_CSRFTOKEN=csrf_token,
            )
        )
        campaign_id = response_mapping(created)['id']
        rejected_submit = as_response(
            session_client.post(reverse('campaigns:submit', args=(campaign_id,)))
        )
        accepted_submit = as_response(
            session_client.post(
                reverse('campaigns:submit', args=(campaign_id,)),
                HTTP_X_CSRFTOKEN=csrf_token,
            )
        )
        administrator = self.make_administrator()
        session_client.force_login(administrator)
        review_url = reverse('campaigns:review', args=(campaign_id,))
        rejected_review = as_response(
            session_client.patch(
                review_url,
                {'status': Campaign.Status.APPROVED},
                format='json',
            )
        )

        self.assertEqual(rejected_create.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(rejected_submit.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(accepted_submit.status_code, status.HTTP_200_OK)
        self.assertEqual(rejected_review.status_code, status.HTTP_403_FORBIDDEN)
