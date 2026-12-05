from rest_framework import serializers

from .models import AuditEvent, Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = (
            'id',
            'kind',
            'title',
            'message',
            'target_url',
            'created_at',
            'read_at',
        )
        read_only_fields = fields


class AuditEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditEvent
        fields = (
            'id',
            'actor_email',
            'action',
            'entity_type',
            'entity_id',
            'summary',
            'details',
            'created_at',
        )
        read_only_fields = fields
