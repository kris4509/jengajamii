from django.urls import path

from .views import (
    AuditEventListView,
    MarkNotificationReadView,
    NotificationListView,
)

app_name = 'activity'

urlpatterns = [
    path('notifications/', NotificationListView.as_view(), name='notifications'),
    path(
        'notifications/<int:notification_id>/read/',
        MarkNotificationReadView.as_view(),
        name='notification-read',
    ),
    path('audit-events/', AuditEventListView.as_view(), name='audit-events'),
]
