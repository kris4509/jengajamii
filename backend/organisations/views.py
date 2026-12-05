from typing import cast

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from activity.models import Notification
from activity.services import notify_user, record_audit_event
from accounts.models import User

from .models import OrganisationProfile
from .serializers import (
    OrganisationApplicationInputSerializer,
    OrganisationDecisionSerializer,
    OrganisationProfileSerializer,
    OrganisationReviewQueueSerializer,
    PublicOrganisationSerializer,
)


class CanReviewOrganisations(BasePermission):
    message = 'Only administrators can review organisation applications.'

    def has_permission(self, request, view):
        del view
        return (
            request.user.is_authenticated
            and request.user.role == User.Role.ADMINISTRATOR
        )


class OrganisationApplicationView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        profile = OrganisationProfile.objects.select_related('county').filter(
            user=request.user,
        ).first()
        application = (
            OrganisationProfileSerializer(profile).data
            if profile is not None
            else None
        )
        return Response({'application': application})

    def post(self, request):
        if request.user.role != User.Role.CITIZEN:
            return Response(
                {'detail': 'Only citizen accounts can apply to represent an organisation.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if OrganisationProfile.objects.filter(user=request.user).exists():
            return Response(
                {'detail': 'An organisation application already exists for this account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = OrganisationApplicationInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = cast(OrganisationProfile, serializer.save(user=request.user))
        return Response(
            OrganisationProfileSerializer(profile).data,
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request):
        profile = get_object_or_404(
            OrganisationProfile.objects.select_related('county'),
            user=request.user,
        )
        if (
            request.user.role != User.Role.CITIZEN
            or profile.status == OrganisationProfile.Status.VERIFIED
        ):
            return Response(
                {'detail': 'This organisation profile can no longer be changed by its owner.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = OrganisationApplicationInputSerializer(
            profile,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        updated_profile = cast(OrganisationProfile, serializer.save())
        return Response(OrganisationProfileSerializer(updated_profile).data)


class OrganisationReviewQueueView(generics.ListAPIView):
    permission_classes = (IsAuthenticated, CanReviewOrganisations)
    serializer_class = OrganisationReviewQueueSerializer
    queryset = OrganisationProfile.objects.filter(
        status=OrganisationProfile.Status.PENDING,
    ).select_related('user', 'county')


class OrganisationReviewView(APIView):
    permission_classes = (IsAuthenticated, CanReviewOrganisations)

    @transaction.atomic
    def patch(self, request, profile_id):
        profile = get_object_or_404(
            OrganisationProfile.objects.select_for_update().select_related('user'),
            pk=profile_id,
        )
        serializer = OrganisationDecisionSerializer(profile, data=request.data)
        serializer.is_valid(raise_exception=True)
        previous_status = profile.status
        reviewed_profile = cast(
            OrganisationProfile,
            serializer.save(reviewed_by=request.user, reviewed_at=timezone.now()),
        )
        record_audit_event(
            request.user,
            action='organisation_application.reviewed',
            entity_type='organisation_application',
            entity_id=reviewed_profile.pk,
            summary=f'Organisation application "{reviewed_profile.name}" reviewed.',
            details={'from': previous_status, 'to': reviewed_profile.status},
        )
        notify_user(
            reviewed_profile.user,
            kind=Notification.Kind.ORGANISATION_REVIEW,
            title='Organisation application reviewed',
            message=(
                f'Your application for {reviewed_profile.name} was '
                f'{OrganisationProfile.Status(reviewed_profile.status).label.lower()}.'
                + (
                    f' Review note: {reviewed_profile.review_note}'
                    if reviewed_profile.review_note
                    else ''
                )
            ),
        )
        return Response(OrganisationReviewQueueSerializer(reviewed_profile).data)


class PublicOrganisationListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicOrganisationSerializer
    queryset = OrganisationProfile.objects.filter(
        status=OrganisationProfile.Status.VERIFIED,
    ).select_related('county')
