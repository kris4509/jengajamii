from typing import TypedDict, cast

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from activity.models import Notification
from activity.services import notify_user, record_audit_event
from accounts.models import User

from .models import (
    County,
    InfrastructureCategory,
    InfrastructureReport,
    InfrastructureReportStatusHistory,
    SubCounty,
    Ward,
)
from .serializers import (
    CitizenInfrastructureReportSerializer,
    CountySerializer,
    InfrastructureCategorySerializer,
    InfrastructureReportCreateSerializer,
    InfrastructureReportFiltersSerializer,
    InfrastructureReportModerationSerializer,
    InfrastructureReportPublicationSerializer,
    PublicInfrastructureReportSerializer,
    InfrastructureReportStatusTransitionSerializer,
    SubCountySerializer,
    WardSerializer,
)


class InfrastructureReportFilters(TypedDict, total=False):
    search: str
    category: int
    status: str
    county: int
    subcounty: int
    ward: int


class InfrastructureCategoryListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = InfrastructureCategorySerializer
    queryset = InfrastructureCategory.objects.filter(is_active=True)


class CountyListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = CountySerializer
    queryset = County.objects.filter(is_active=True)


class SubCountyListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = SubCountySerializer

    def get_queryset(self):
        county = get_object_or_404(
            County.objects.filter(is_active=True),
            pk=self.kwargs['county_id'],
        )
        return SubCounty.objects.filter(county=county)


class WardListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = WardSerializer

    def get_queryset(self):
        subcounty = get_object_or_404(
            SubCounty.objects.filter(county__is_active=True),
            pk=self.kwargs['subcounty_id'],
        )
        return Ward.objects.filter(subcounty=subcounty)


class InfrastructureReportListCreateView(generics.ListCreateAPIView):
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated()]
        return [AllowAny()]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return PublicInfrastructureReportSerializer
        return InfrastructureReportCreateSerializer

    def get_queryset(self):
        request = cast(Request, self.request)
        filter_serializer = InfrastructureReportFiltersSerializer(
            data=request.query_params,
        )
        filter_serializer.is_valid(raise_exception=True)
        filters = cast(InfrastructureReportFilters, filter_serializer.validated_data)
        reports = InfrastructureReport.objects.filter(is_public=True).select_related(
            'category',
            'ward__subcounty__county',
        )

        if search := filters.get('search'):
            reports = reports.filter(
                Q(reference__icontains=search)
                | Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(location_detail__icontains=search)
                | Q(category__name__icontains=search)
                | Q(ward__name__icontains=search)
                | Q(ward__subcounty__name__icontains=search)
                | Q(ward__subcounty__county__name__icontains=search)
            )
        if category := filters.get('category'):
            reports = reports.filter(category_id=category)
        if status_value := filters.get('status'):
            reports = reports.filter(status=status_value)
        if county := filters.get('county'):
            reports = reports.filter(ward__subcounty__county_id=county)
        if subcounty := filters.get('subcounty'):
            reports = reports.filter(ward__subcounty_id=subcounty)
        if ward := filters.get('ward'):
            reports = reports.filter(ward_id=ward)
        return reports

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user)


class PublicInfrastructureReportDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicInfrastructureReportSerializer
    queryset = InfrastructureReport.objects.filter(is_public=True).select_related(
        'category',
        'ward__subcounty__county',
    )


class CitizenInfrastructureReportListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = CitizenInfrastructureReportSerializer

    def get_queryset(self):
        return InfrastructureReport.objects.filter(
            reporter=self.request.user,
        ).select_related(
            'category',
            'ward__subcounty__county',
        ).prefetch_related('status_history')


class CanTransitionInfrastructureReportStatus(BasePermission):
    message = 'Only field verifiers and administrators can change report status.'

    def has_permission(self, request, view):
        del view
        return (
            request.user.is_authenticated
            and request.user.role
            in (User.Role.FIELD_VERIFIER, User.Role.ADMINISTRATOR)
        )


class CanManageInfrastructureReportPublication(BasePermission):
    message = 'Only administrators can publish or unpublish reports.'

    def has_permission(self, request, view):
        del view
        return (
            request.user.is_authenticated
            and request.user.role == User.Role.ADMINISTRATOR
        )


class InfrastructureReportModerationListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated, CanTransitionInfrastructureReportStatus)
    serializer_class = InfrastructureReportModerationSerializer
    queryset = InfrastructureReport.objects.select_related(
        'category',
        'ward__subcounty__county',
    ).prefetch_related('status_history')


class InfrastructureReportPublicationView(APIView):
    permission_classes = (IsAuthenticated, CanManageInfrastructureReportPublication)

    @transaction.atomic
    def patch(self, request, report_id):
        report = get_object_or_404(
            InfrastructureReport.objects.select_for_update(),
            pk=report_id,
        )
        serializer = InfrastructureReportPublicationSerializer(
            report,
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)
        previous_publication_state = report.is_public
        updated_report = cast(InfrastructureReport, serializer.save())
        if updated_report.is_public != previous_publication_state:
            record_audit_event(
                request.user,
                action='report.publication_changed',
                entity_type='report',
                entity_id=updated_report.pk,
                summary=f'Report {updated_report.reference} publication changed.',
                details={
                    'from': previous_publication_state,
                    'to': updated_report.is_public,
                },
            )
        return Response(
            {
                'id': updated_report.pk,
                'reference': updated_report.reference,
                'is_public': updated_report.is_public,
            }
        )


class InfrastructureReportStatusTransitionView(APIView):
    permission_classes = (IsAuthenticated, CanTransitionInfrastructureReportStatus)

    @transaction.atomic
    def patch(self, request, report_id):
        report = get_object_or_404(
            InfrastructureReport.objects.select_for_update(),
            pk=report_id,
        )
        serializer = InfrastructureReportStatusTransitionSerializer(
            report,
            data=request.data,
            many=False,
        )
        serializer.is_valid(raise_exception=True)
        previous_status = report.status
        history = cast(
            InfrastructureReportStatusHistory,
            serializer.save(changed_by=request.user),
        )
        record_audit_event(
            request.user,
            action='report.status_changed',
            entity_type='report',
            entity_id=report.pk,
            summary=f'Report {report.reference} status changed.',
            details={'from': previous_status, 'to': report.status},
        )
        notify_user(
            report.reporter,
            kind=Notification.Kind.REPORT_STATUS,
            title='Infrastructure report status updated',
            message=(
                f'Report {report.reference} is now '
                f'{InfrastructureReport.Status(report.status).label.lower()}.'
            ),
        )
        return Response(
            {
                'id': report.pk,
                'reference': report.reference,
                'status': report.status,
                'history': {
                    'id': history.pk,
                    'previous_status': history.previous_status,
                    'new_status': history.new_status,
                    'changed_by': request.user.pk,
                    'note': history.note,
                    'changed_at': history.changed_at,
                },
            }
        )
