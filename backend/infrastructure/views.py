from typing import cast

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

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
    CountySerializer,
    InfrastructureCategorySerializer,
    InfrastructureReportCreateSerializer,
    InfrastructureReportStatusTransitionSerializer,
    SubCountySerializer,
    WardSerializer,
)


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


class InfrastructureReportCreateView(generics.CreateAPIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    serializer_class = InfrastructureReportCreateSerializer

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user)


class CanTransitionInfrastructureReportStatus(BasePermission):
    message = 'Only field verifiers and administrators can change report status.'

    def has_permission(self, request, view):
        del view
        return (
            request.user.is_authenticated
            and request.user.role
            in (User.Role.FIELD_VERIFIER, User.Role.ADMINISTRATOR)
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
        history = cast(
            InfrastructureReportStatusHistory,
            serializer.save(changed_by=request.user),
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
