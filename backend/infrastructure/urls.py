from django.urls import path

from .views import (
    CitizenInfrastructureReportListView,
    CountyListView,
    InfrastructureCategoryListView,
    InfrastructureReportModerationListView,
    InfrastructureReportListCreateView,
    InfrastructureReportPublicationView,
    InfrastructureReportStatusTransitionView,
    PublicInfrastructureReportDetailView,
    SubCountyListView,
    WardListView,
)

app_name = 'infrastructure'

urlpatterns = [
    path('categories/', InfrastructureCategoryListView.as_view(), name='categories'),
    path('counties/', CountyListView.as_view(), name='counties'),
    path(
        'counties/<int:county_id>/subcounties/',
        SubCountyListView.as_view(),
        name='subcounties',
    ),
    path(
        'subcounties/<int:subcounty_id>/wards/',
        WardListView.as_view(),
        name='wards',
    ),
    path(
        'my-reports/',
        CitizenInfrastructureReportListView.as_view(),
        name='my-report-list',
    ),
    path(
        'moderation/reports/',
        InfrastructureReportModerationListView.as_view(),
        name='moderation-report-list',
    ),
    path('reports/', InfrastructureReportListCreateView.as_view(), name='report-list'),
    path(
        'reports/<int:report_id>/publication/',
        InfrastructureReportPublicationView.as_view(),
        name='report-publication',
    ),
    path(
        'reports/<int:pk>/',
        PublicInfrastructureReportDetailView.as_view(),
        name='report-detail',
    ),
    path(
        'reports/<int:report_id>/status/',
        InfrastructureReportStatusTransitionView.as_view(),
        name='report-status',
    ),
]
