from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User

from .models import AuditEvent, Notification
from .serializers import AuditEventSerializer, NotificationSerializer


class IsAdministrator(BasePermission):
    message = 'Only administrators can view audit events.'

    def has_permission(self, request, view):
        del view
        return (
            request.user.is_authenticated
            and request.user.role == User.Role.ADMINISTRATOR
        )


class NotificationListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = NotificationSerializer

    def get_queryset(self):
        return Notification.objects.filter(
            recipient=self.request.user,
        )


class MarkNotificationReadView(APIView):
    permission_classes = (IsAuthenticated,)

    def patch(self, request, notification_id):
        if request.data:
            return Response(
                {'detail': 'Marking a notification read does not accept additional fields.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        notification = get_object_or_404(
            Notification.objects.filter(recipient=request.user),
            pk=notification_id,
        )
        if notification.read_at is None:
            notification.read_at = timezone.now()
            notification.save(update_fields=('read_at',))
        return Response(NotificationSerializer(notification).data)


class AuditEventListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated, IsAdministrator)
    serializer_class = AuditEventSerializer
    queryset = AuditEvent.objects.all().order_by('-created_at', '-pk')[:100]
