from django.urls import path

from .views import (
    OrganisationApplicationView,
    OrganisationReviewQueueView,
    OrganisationReviewView,
    PublicOrganisationListView,
)

app_name = 'organisations'

urlpatterns = [
    path('', PublicOrganisationListView.as_view(), name='public-list'),
    path('application/', OrganisationApplicationView.as_view(), name='application'),
    path('applications/', OrganisationReviewQueueView.as_view(), name='review-list'),
    path(
        'applications/<int:profile_id>/review/',
        OrganisationReviewView.as_view(),
        name='review',
    ),
]
