from typing import cast

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from activity.models import Notification
from activity.services import notify_user, record_audit_event
from accounts.models import User
from campaigns.models import Campaign
from organisations.models import OrganisationProfile

from .models import Contribution
from .serializers import (
    CitizenContributionSerializer,
    ContributionInputSerializer,
    ContributionStatusSerializer,
    OrganisationContributionSerializer,
)


class CanOfferContributions(BasePermission):
    message = 'A signed-in citizen account is required to offer a contribution.'

    def has_permission(self, request, view):
        del view
        return (
            request.user.is_authenticated
            and request.user.role == User.Role.CITIZEN
        )


class CanManageOrganisationContributions(BasePermission):
    message = 'A verified organisation account is required to manage contributions.'

    def has_permission(self, request, view):
        del view
        return (
            request.user.is_authenticated
            and request.user.role == User.Role.ORGANISATION
            and OrganisationProfile.objects.filter(
                user=request.user,
                status=OrganisationProfile.Status.VERIFIED,
            ).exists()
        )


class CampaignContributionCreateView(APIView):
    permission_classes = (IsAuthenticated, CanOfferContributions)

    @transaction.atomic
    def post(self, request, campaign_id):
        serializer = ContributionInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        campaign = get_object_or_404(
            Campaign.objects.select_for_update().filter(
                status=Campaign.Status.APPROVED,
                organisation__status=OrganisationProfile.Status.VERIFIED,
            ),
            pk=campaign_id,
        )
        contribution = serializer.save(
            campaign=campaign,
            contributor=request.user,
            status=Contribution.Status.PENDING,
        )
        return Response(
            CitizenContributionSerializer(contribution).data,
            status=status.HTTP_201_CREATED,
        )


class MyContributionListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated, CanOfferContributions)
    serializer_class = CitizenContributionSerializer

    def get_queryset(self):
        return Contribution.objects.filter(
            contributor=self.request.user,
        ).select_related('campaign', 'campaign__organisation')


class WithdrawContributionView(APIView):
    permission_classes = (IsAuthenticated, CanOfferContributions)

    @transaction.atomic
    def post(self, request, contribution_id):
        if request.data:
            return Response(
                {'detail': 'Withdrawing a contribution does not accept additional fields.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        contribution = get_object_or_404(
            Contribution.objects.select_for_update().filter(
                contributor=request.user,
            ),
            pk=contribution_id,
        )
        if contribution.status != Contribution.Status.PENDING:
            return Response(
                {'detail': 'Only pending contributions can be withdrawn.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        contribution.status = Contribution.Status.WITHDRAWN
        contribution.save(update_fields=('status', 'updated_at'))
        return Response(CitizenContributionSerializer(contribution).data)


class OrganisationContributionListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated, CanManageOrganisationContributions)
    serializer_class = OrganisationContributionSerializer

    def get_queryset(self):
        return Contribution.objects.filter(
            campaign__organisation__user=self.request.user,
        ).select_related(
            'campaign',
            'campaign__organisation',
            'contributor',
        )


class OrganisationContributionStatusView(APIView):
    permission_classes = (IsAuthenticated, CanManageOrganisationContributions)

    @transaction.atomic
    def patch(self, request, contribution_id):
        serializer = ContributionStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contribution = get_object_or_404(
            Contribution.objects.select_for_update().filter(
                campaign__organisation__user=request.user,
            ),
            pk=contribution_id,
        )
        validated_data = cast(dict[str, str], serializer.validated_data)
        new_status = validated_data['status']
        allowed_transitions: dict[str, set[str]] = {
            Contribution.Status.PENDING: {
                Contribution.Status.ACCEPTED,
                Contribution.Status.DECLINED,
            },
            Contribution.Status.ACCEPTED: {
                Contribution.Status.FULFILLED,
                Contribution.Status.DECLINED,
            },
        }
        if new_status not in allowed_transitions.get(contribution.status, set()):
            return Response(
                {'detail': 'This contribution cannot move to the requested status.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        previous_status = contribution.status
        if new_status == Contribution.Status.ACCEPTED:
            contribution.accepted_at = timezone.now()
        elif new_status == Contribution.Status.FULFILLED:
            contribution.fulfilled_at = timezone.now()
        contribution.status = new_status
        contribution.save(
            update_fields=('status', 'accepted_at', 'fulfilled_at', 'updated_at')
        )
        record_audit_event(
            request.user,
            action='contribution.status_changed',
            entity_type='contribution',
            entity_id=contribution.pk,
            summary=f'Contribution for "{contribution.campaign.title}" updated.',
            details={'from': previous_status, 'to': contribution.status},
        )
        notify_user(
            contribution.contributor,
            kind=Notification.Kind.CONTRIBUTION_STATUS,
            title='Contribution offer updated',
            message=(
                f'Your offer to "{contribution.campaign.title}" was '
                f'{Contribution.Status(contribution.status).label.lower()}.'
            ),
        )
        return Response(OrganisationContributionSerializer(contribution).data)
