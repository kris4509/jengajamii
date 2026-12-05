from decimal import Decimal
from typing import cast

from django.urls import reverse
from rest_framework import status
from rest_framework.response import Response
from rest_framework.test import APIClient, APITestCase

from activity.models import AuditEvent, Notification
from accounts.models import User
from campaigns.models import Campaign, CampaignCategory
from organisations.models import OrganisationProfile

from .models import Contribution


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


def response_id(response: Response) -> int:
    value = response_mapping(response).get('id')
    if not isinstance(value, int):
        raise AssertionError('Expected the response to contain an integer id.')
    return value


class ContributionApiTests(APITestCase):
    def setUp(self):
        self.organisation_user = User.objects.create_user(
            email='verified-contribution-owner@example.org',
            password='A-strong-password-42',
            role=User.Role.ORGANISATION,
        )
        self.organisation = OrganisationProfile.objects.create(
            user=self.organisation_user,
            name='Community Action Network',
            description='A verified community organisation.',
            contact_email='contact@community-action.example',
            contact_phone='+254700000000',
            status=OrganisationProfile.Status.VERIFIED,
        )
        self.category = CampaignCategory.objects.create(name='Community support')
        self.campaign = self.create_campaign()
        self.citizen = User.objects.create_user(
            email='contributor@example.org',
            password='A-strong-password-42',
            first_name='Amani',
            last_name='Mwangangi',
        )
        self.other_citizen = User.objects.create_user(
            email='other-contributor@example.org',
            password='A-strong-password-42',
        )
        self.citizen_client = APIClient()
        self.citizen_client.force_authenticate(user=self.citizen)
        self.organisation_client = APIClient()
        self.organisation_client.force_authenticate(user=self.organisation_user)
        self.campaign_create_url = reverse(
            'contributions:campaign-create',
            args=(self.campaign.pk,),
        )
        self.citizen_list_url = reverse('contributions:mine')
        self.organisation_list_url = reverse('contributions:organisation-list')
        self.public_campaign_url = reverse(
            'campaigns:public-detail',
            args=(self.campaign.pk,),
        )

    def create_campaign(self, status_value=Campaign.Status.APPROVED):
        category = getattr(self, 'category', None)
        if category is None:
            category = CampaignCategory.objects.create(name='Community support')
        return Campaign.objects.create(
            organisation=self.organisation,
            category=category,
            title='Community clinic supplies',
            summary='Support essential supplies for the local clinic.',
            description='The community clinic needs supplies.',
            target_amount=Decimal('10000.00'),
            status=status_value,
        )

    def create_offer(
        self,
        client: APIClient,
        contribution_type: str = Contribution.Type.MONETARY,
        amount: str | None = '1250.00',
        description: str = '',
        campaign_id: int | None = None,
    ) -> Response:
        target_campaign_id = campaign_id or self.campaign.pk
        url = reverse(
            'contributions:campaign-create',
            args=(target_campaign_id,),
        )
        return as_response(
            client.post(
                url,
                {
                    'contribution_type': contribution_type,
                    'amount': amount,
                    'description': description,
                },
                format='json',
            )
        )

    def set_organisation_status(self, contribution_id: int, new_status: str) -> Response:
        return as_response(
            self.organisation_client.patch(
                reverse(
                    'contributions:organisation-status',
                    args=(contribution_id,),
                ),
                {'status': new_status},
                format='json',
            )
        )

    def test_only_citizens_can_offer_to_currently_approved_campaigns(self):
        anonymous_response = as_response(
            APIClient().post(
                self.campaign_create_url,
                {
                    'contribution_type': Contribution.Type.MONETARY,
                    'amount': '1250.00',
                },
                format='json',
            )
        )
        organisation_response = self.create_offer(self.organisation_client)
        draft_campaign = self.create_campaign(Campaign.Status.DRAFT)
        draft_response = self.create_offer(
            self.citizen_client,
            campaign_id=draft_campaign.pk,
        )
        created = self.create_offer(self.citizen_client)

        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(organisation_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(draft_response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response_mapping(created)['status'], Contribution.Status.PENDING)
        self.assertEqual(
            response_mapping(created)['amount'],
            '1250.00',
        )
        self.assertTrue(response_mapping(created)['campaign_is_public'])
        public_campaign = response_mapping(
            as_response(APIClient().get(self.public_campaign_url))
        )
        self.assertEqual(public_campaign['fulfilled_monetary_amount'], '0.00')
        self.assertEqual(public_campaign['fulfilled_contribution_count'], 0)

    def test_non_cash_offers_require_details_and_cannot_include_money_amounts(self):
        valid_offers = [
            (Contribution.Type.GOODS, 'Supplies for the clinic.'),
            (Contribution.Type.SERVICES, 'Plumbing repairs for the clinic.'),
            (Contribution.Type.VOLUNTEER, 'Volunteer nursing support on Saturdays.'),
        ]
        responses = [
            self.create_offer(
                self.citizen_client,
                contribution_type=contribution_type,
                amount=None,
                description=description,
            )
            for contribution_type, description in valid_offers
        ]
        missing_details = self.create_offer(
            self.citizen_client,
            contribution_type=Contribution.Type.GOODS,
            amount=None,
            description='   ',
        )
        non_cash_amount = self.create_offer(
            self.citizen_client,
            contribution_type=Contribution.Type.GOODS,
            amount='10.00',
            description='Clinic supplies.',
        )
        missing_money_amount = self.create_offer(
            self.citizen_client,
            contribution_type=Contribution.Type.MONETARY,
            amount=None,
        )
        forged_status = as_response(
            self.citizen_client.post(
                self.campaign_create_url,
                {
                    'contribution_type': Contribution.Type.MONETARY,
                    'amount': '100.00',
                    'status': Contribution.Status.FULFILLED,
                },
                format='json',
            )
        )

        self.assertTrue(all(response.status_code == status.HTTP_201_CREATED for response in responses))
        self.assertEqual(missing_details.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(non_cash_amount.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(missing_money_amount.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(forged_status.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Contribution.objects.count(), 3)

    def test_citizen_history_is_private_and_contributors_can_withdraw_pending_offers(self):
        created = self.create_offer(self.citizen_client)
        contribution_id = response_id(created)
        other_client = APIClient()
        other_client.force_authenticate(user=self.other_citizen)
        other_history = as_response(other_client.get(self.citizen_list_url))
        other_withdrawal = as_response(
            other_client.post(
                reverse('contributions:withdraw', args=(contribution_id,)),
            )
        )
        withdrawn = as_response(
            self.citizen_client.post(
                reverse('contributions:withdraw', args=(contribution_id,)),
            )
        )
        repeated_withdrawal = as_response(
            self.citizen_client.post(
                reverse('contributions:withdraw', args=(contribution_id,)),
            )
        )
        citizen_history = as_response(self.citizen_client.get(self.citizen_list_url))
        public_campaign = response_mapping(
            as_response(APIClient().get(self.public_campaign_url))
        )

        self.assertEqual(response_list(other_history), [])
        self.assertEqual(other_withdrawal.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response_mapping(withdrawn)['status'], Contribution.Status.WITHDRAWN)
        self.assertEqual(repeated_withdrawal.status_code, status.HTTP_400_BAD_REQUEST)
        history_record = response_list(citizen_history)[0]
        self.assertEqual(history_record['status'], Contribution.Status.WITHDRAWN)
        self.assertNotIn('contributor_email', history_record)
        self.assertEqual(public_campaign['fulfilled_monetary_amount'], '0.00')
        self.assertEqual(public_campaign['fulfilled_contribution_count'], 0)

    def test_organisation_can_accept_and_fulfil_its_offers_and_public_progress_is_aggregate_only(self):
        monetary_offer = self.create_offer(
            self.citizen_client,
            amount='2500.00',
        )
        goods_offer = self.create_offer(
            self.citizen_client,
            contribution_type=Contribution.Type.GOODS,
            amount=None,
            description='Five clinic first-aid kits.',
        )
        declined_offer = self.create_offer(
            self.citizen_client,
            amount='500.00',
        )
        monetary_id = response_id(monetary_offer)
        goods_id = response_id(goods_offer)
        declined_id = response_id(declined_offer)

        organisation_list = as_response(
            self.organisation_client.get(self.organisation_list_url)
        )
        private_offer = response_list(organisation_list)[0]
        self.assertEqual(private_offer['contributor_email'], self.citizen.email)
        self.assertEqual(private_offer['contributor_name'], 'Amani Mwangangi')

        premature_fulfillment = self.set_organisation_status(
            monetary_id,
            Contribution.Status.FULFILLED,
        )
        accepted_money = self.set_organisation_status(
            monetary_id,
            Contribution.Status.ACCEPTED,
        )
        accepted_goods = self.set_organisation_status(
            goods_id,
            Contribution.Status.ACCEPTED,
        )
        fulfilled_money = self.set_organisation_status(
            monetary_id,
            Contribution.Status.FULFILLED,
        )
        fulfilled_goods = self.set_organisation_status(
            goods_id,
            Contribution.Status.FULFILLED,
        )
        declined = self.set_organisation_status(
            declined_id,
            Contribution.Status.DECLINED,
        )
        citizen_history = response_list(
            as_response(self.citizen_client.get(self.citizen_list_url))
        )
        citizen_fulfilled_offer = next(
            contribution
            for contribution in citizen_history
            if contribution['id'] == monetary_id
        )
        public_campaign = response_mapping(
            as_response(APIClient().get(self.public_campaign_url))
        )

        self.assertEqual(premature_fulfillment.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response_mapping(accepted_money)['status'], Contribution.Status.ACCEPTED)
        self.assertIsNotNone(response_mapping(accepted_money)['accepted_at'])
        self.assertEqual(response_mapping(accepted_goods)['status'], Contribution.Status.ACCEPTED)
        self.assertEqual(response_mapping(fulfilled_money)['status'], Contribution.Status.FULFILLED)
        self.assertIsNotNone(response_mapping(fulfilled_money)['fulfilled_at'])
        self.assertEqual(response_mapping(fulfilled_goods)['status'], Contribution.Status.FULFILLED)
        self.assertEqual(response_mapping(declined)['status'], Contribution.Status.DECLINED)
        self.assertEqual(
            Notification.objects.filter(
                recipient=self.citizen,
                kind=Notification.Kind.CONTRIBUTION_STATUS,
            ).count(),
            5,
        )
        self.assertEqual(
            AuditEvent.objects.filter(
                entity_type=AuditEvent.EntityType.CONTRIBUTION,
                action='contribution.status_changed',
            ).count(),
            5,
        )
        self.assertEqual(public_campaign['fulfilled_monetary_amount'], '2500.00')
        self.assertEqual(public_campaign['fulfilled_contribution_count'], 2)
        self.assertNotIn('contributor_email', public_campaign)
        self.assertNotIn('contributor_name', public_campaign)
        self.assertNotIn('organisation_email', public_campaign)
        self.assertNotIn('Five clinic first-aid kits.', public_campaign.values())
        self.assertEqual(
            citizen_fulfilled_offer['organisation_email'],
            self.organisation.contact_email,
        )
        self.assertTrue(citizen_fulfilled_offer['campaign_is_public'])
        self.assertNotIn('status', public_campaign)

        self.campaign.status = Campaign.Status.DRAFT
        self.campaign.save(update_fields=['status'])
        hidden_campaign_history = response_list(
            as_response(self.citizen_client.get(self.citizen_list_url))
        )
        hidden_campaign_offer = next(
            contribution
            for contribution in hidden_campaign_history
            if contribution['id'] == monetary_id
        )
        self.assertFalse(hidden_campaign_offer['campaign_is_public'])

    def test_organisation_cannot_manage_another_organisations_contributions(self):
        offer = self.create_offer(self.citizen_client)
        contribution_id = response_id(offer)
        other_owner = User.objects.create_user(
            email='another-verified-owner@example.org',
            password='A-strong-password-42',
            role=User.Role.ORGANISATION,
        )
        OrganisationProfile.objects.create(
            user=other_owner,
            name='Another Verified Organisation',
            description='A separate verified organisation.',
            contact_email='another@example.org',
            contact_phone='+254700000001',
            status=OrganisationProfile.Status.VERIFIED,
        )
        other_organisation_client = APIClient()
        other_organisation_client.force_authenticate(user=other_owner)
        hidden_list = as_response(
            other_organisation_client.get(self.organisation_list_url)
        )
        cross_owner_update = as_response(
            other_organisation_client.patch(
                reverse(
                    'contributions:organisation-status',
                    args=(contribution_id,),
                ),
                {'status': Contribution.Status.ACCEPTED},
                format='json',
            )
        )

        self.assertEqual(response_list(hidden_list), [])
        self.assertEqual(cross_owner_update.status_code, status.HTTP_404_NOT_FOUND)

    def test_organisation_can_decline_pending_or_accepted_offers_but_terminal_states_cannot_change(self):
        pending_offer = self.create_offer(self.citizen_client)
        pending_id = response_id(pending_offer)
        declined = self.set_organisation_status(pending_id, Contribution.Status.DECLINED)
        repeated_decision = self.set_organisation_status(pending_id, Contribution.Status.ACCEPTED)
        accepted_offer = self.create_offer(self.citizen_client)
        accepted_id = response_id(accepted_offer)
        accepted = self.set_organisation_status(accepted_id, Contribution.Status.ACCEPTED)
        declined_after_accept = self.set_organisation_status(
            accepted_id,
            Contribution.Status.DECLINED,
        )
        withdrawn_after_accept = as_response(
            self.citizen_client.post(
                reverse('contributions:withdraw', args=(accepted_id,)),
            )
        )

        self.assertEqual(response_mapping(declined)['status'], Contribution.Status.DECLINED)
        self.assertEqual(repeated_decision.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response_mapping(accepted)['status'], Contribution.Status.ACCEPTED)
        self.assertEqual(
            response_mapping(declined_after_accept)['status'],
            Contribution.Status.DECLINED,
        )
        self.assertEqual(withdrawn_after_accept.status_code, status.HTTP_400_BAD_REQUEST)

    def test_contribution_creation_withdrawal_and_organisation_updates_require_csrf(self):
        session_client = APIClient(enforce_csrf_checks=True)
        session_client.force_login(self.citizen)
        csrf_response = as_response(session_client.get(reverse('accounts:csrf')))
        csrf_token = response_mapping(csrf_response)['csrfToken']
        input_data = {
            'contribution_type': Contribution.Type.MONETARY,
            'amount': '150.00',
        }
        rejected_create = as_response(
            session_client.post(self.campaign_create_url, input_data, format='json')
        )
        created = as_response(
            session_client.post(
                self.campaign_create_url,
                input_data,
                format='json',
                HTTP_X_CSRFTOKEN=csrf_token,
            )
        )
        contribution_id = response_id(created)
        rejected_withdrawal = as_response(
            session_client.post(
                reverse('contributions:withdraw', args=(contribution_id,)),
            )
        )
        accepted_withdrawal = as_response(
            session_client.post(
                reverse('contributions:withdraw', args=(contribution_id,)),
                HTTP_X_CSRFTOKEN=csrf_token,
            )
        )
        session_client.force_login(self.organisation_user)
        rejected_organisation_update = as_response(
            session_client.patch(
                reverse(
                    'contributions:organisation-status',
                    args=(contribution_id,),
                ),
                {'status': Contribution.Status.ACCEPTED},
                format='json',
            )
        )
        accepted_organisation_update = as_response(
            session_client.patch(
                reverse(
                    'contributions:organisation-status',
                    args=(contribution_id,),
                ),
                {'status': Contribution.Status.ACCEPTED},
                format='json',
                HTTP_X_CSRFTOKEN=csrf_token,
            )
        )

        self.assertEqual(rejected_create.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(rejected_withdrawal.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(accepted_withdrawal.status_code, status.HTTP_200_OK)
        self.assertEqual(rejected_organisation_update.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(accepted_organisation_update.status_code, status.HTTP_400_BAD_REQUEST)
