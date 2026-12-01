from django.urls import path

from .views import (
    CampaignContributionCreateView,
    MyContributionListView,
    OrganisationContributionListView,
    OrganisationContributionStatusView,
    WithdrawContributionView,
)

app_name = 'contributions'

urlpatterns = [
    path('campaigns/<int:campaign_id>/', CampaignContributionCreateView.as_view(), name='campaign-create'),
    path('mine/', MyContributionListView.as_view(), name='mine'),
    path('mine/<int:contribution_id>/withdraw/', WithdrawContributionView.as_view(), name='withdraw'),
    path('organisation/', OrganisationContributionListView.as_view(), name='organisation-list'),
    path(
        'organisation/<int:contribution_id>/status/',
        OrganisationContributionStatusView.as_view(),
        name='organisation-status',
    ),
]
