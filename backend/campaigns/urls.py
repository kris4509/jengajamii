from django.urls import path

from .views import (
    CampaignCategoryListView,
    CampaignReviewQueueView,
    CampaignReviewView,
    MyCampaignDetailView,
    MyCampaignListCreateView,
    PublicCampaignDetailView,
    PublicCampaignListView,
    SubmitCampaignView,
)

app_name = 'campaigns'

urlpatterns = [
    path('categories/', CampaignCategoryListView.as_view(), name='categories'),
    path('mine/', MyCampaignListCreateView.as_view(), name='mine'),
    path('mine/<int:campaign_id>/', MyCampaignDetailView.as_view(), name='mine-detail'),
    path('mine/<int:campaign_id>/submit/', SubmitCampaignView.as_view(), name='submit'),
    path('review/', CampaignReviewQueueView.as_view(), name='review-list'),
    path('review/<int:campaign_id>/', CampaignReviewView.as_view(), name='review'),
    path('', PublicCampaignListView.as_view(), name='public-list'),
    path('<int:pk>/', PublicCampaignDetailView.as_view(), name='public-detail'),
]
