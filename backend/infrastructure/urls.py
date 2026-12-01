from django.urls import path

from .views import (
    CountyListView,
    InfrastructureCategoryListView,
    InfrastructureReportCreateView,
    InfrastructureReportStatusTransitionView,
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
    path('reports/', InfrastructureReportCreateView.as_view(), name='report-list'),
    path(
        'reports/<int:report_id>/status/',
        InfrastructureReportStatusTransitionView.as_view(),
        name='report-status',
    ),
]
