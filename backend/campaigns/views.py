from decimal import Decimal
from typing import cast

from django.db import transaction
from django.db.models import Count, DecimalField, Q, Sum, Value
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from activity.models import Notification
from activity.services import notify_user, record_audit_event
from accounts.models import User
from contributions.models import Contribution
from organisations.models import OrganisationProfile

from .models import Campaign, CampaignCategory
from .serializers import (
    CampaignCategorySerializer,
    CampaignDecisionSerializer,
    CampaignInputSerializer,
    CampaignOwnerSerializer,
    CampaignReviewQueueSerializer,
    PublicCampaignSerializer,
)


class CanManageVerifiedCampaigns(BasePermission):
    message = 'A verified organisation account is required to manage campaigns.'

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


class CanReviewCampaigns(BasePermission):
    message = 'Only administrators can review campaigns.'

    def has_permission(self, request, view):
        del view
        return (
            request.user.is_authenticated
            and request.user.role == User.Role.ADMINISTRATOR
        )


class CampaignCategoryListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = CampaignCategorySerializer
    queryset = CampaignCategory.objects.filter(is_active=True)


class MyCampaignListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsAuthenticated, CanManageVerifiedCampaigns)

    def get_queryset(self):
        return Campaign.objects.filter(
            organisation__user=self.request.user,
        ).select_related('category', 'county')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CampaignInputSerializer
        return CampaignOwnerSerializer

    def perform_create(self, serializer):
        organisation = get_object_or_404(
            OrganisationProfile.objects.filter(
                user=self.request.user,
                status=OrganisationProfile.Status.VERIFIED,
            ),
        )
        serializer.save(
            organisation=organisation,
            status=Campaign.Status.DRAFT,
        )


class MyCampaignDetailView(generics.UpdateAPIView):
    permission_classes = (IsAuthenticated, CanManageVerifiedCampaigns)
    serializer_class = CampaignInputSerializer
    lookup_url_kwarg = 'campaign_id'
    http_method_names = ['patch', 'options']

    def get_queryset(self):
        return Campaign.objects.filter(
            organisation__user=self.request.user,
        ).select_related('category', 'county')


class SubmitCampaignView(APIView):
    permission_classes = (IsAuthenticated, CanManageVerifiedCampaigns)

    @transaction.atomic
    def post(self, request, campaign_id):
        if request.data:
            return Response(
                {'detail': 'Submitting a campaign does not accept additional fields.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        campaign = get_object_or_404(
            Campaign.objects.select_for_update().filter(
                organisation__user=request.user,
            ),
            pk=campaign_id,
        )
        if campaign.status != Campaign.Status.DRAFT:
            return Response(
                {'detail': 'Only draft campaigns can be submitted for review.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        campaign.status = Campaign.Status.PENDING
        campaign.submitted_at = timezone.now()
        campaign.save(update_fields=('status', 'submitted_at', 'updated_at'))
        return Response(CampaignOwnerSerializer(campaign).data)


class CampaignReviewQueueView(generics.ListAPIView):
    permission_classes = (IsAuthenticated, CanReviewCampaigns)
    serializer_class = CampaignReviewQueueSerializer
    queryset = Campaign.objects.filter(
        status=Campaign.Status.PENDING,
    ).select_related('organisation__user', 'category', 'county')


class CampaignReviewView(APIView):
    permission_classes = (IsAuthenticated, CanReviewCampaigns)

    @transaction.atomic
    def patch(self, request, campaign_id):
        campaign = get_object_or_404(
            Campaign.objects.select_for_update().select_related(
                'organisation__user',
                'category',
                'county',
            ),
            pk=campaign_id,
        )
        serializer = CampaignDecisionSerializer(campaign, data=request.data)
        serializer.is_valid(raise_exception=True)
        previous_status = campaign.status
        reviewed_campaign = cast(
            Campaign,
            serializer.save(reviewed_by=request.user, reviewed_at=timezone.now()),
        )
        record_audit_event(
            request.user,
            action='campaign.reviewed',
            entity_type='campaign',
            entity_id=reviewed_campaign.pk,
            summary=f'Campaign "{reviewed_campaign.title}" reviewed.',
            details={'from': previous_status, 'to': reviewed_campaign.status},
        )
        notify_user(
            reviewed_campaign.organisation.user,
            kind=Notification.Kind.CAMPAIGN_REVIEW,
            title='Campaign review complete',
            message=(
                f'Your campaign "{reviewed_campaign.title}" was '
                f'{Campaign.Status(reviewed_campaign.status).label.lower()}.'
                + (
                    f' Review note: {reviewed_campaign.review_note}'
                    if reviewed_campaign.review_note
                    else ''
                )
            ),
        )
        return Response(CampaignReviewQueueSerializer(reviewed_campaign).data)


class PublicCampaignListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicCampaignSerializer

    def get_queryset(self):
        return public_campaign_queryset()


class PublicCampaignDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicCampaignSerializer

    def get_queryset(self):
        return public_campaign_queryset()


def public_campaign_queryset():
    return Campaign.objects.filter(
        status=Campaign.Status.APPROVED,
        organisation__status=OrganisationProfile.Status.VERIFIED,
    ).select_related(
        'organisation',
        'category',
        'county',
    ).annotate(
        fulfilled_monetary_amount=Coalesce(
            Sum(
                'contributions__amount',
                filter=Q(
                    contributions__contribution_type=Contribution.Type.MONETARY,
                    contributions__status=Contribution.Status.FULFILLED,
                ),
            ),
            Value(Decimal('0.00')),
            output_field=DecimalField(max_digits=16, decimal_places=2),
        ),
        fulfilled_contribution_count=Count(
            'contributions',
            filter=Q(contributions__status=Contribution.Status.FULFILLED),
        ),
    )
