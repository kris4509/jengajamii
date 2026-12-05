from django.conf import settings
from django.db import models


class Notification(models.Model):
    class Kind(models.TextChoices):
        REPORT_STATUS = 'report_status', 'Report status'
        ORGANISATION_REVIEW = 'organisation_review', 'Organisation application review'
        CAMPAIGN_REVIEW = 'campaign_review', 'Campaign review'
        CONTRIBUTION_STATUS = 'contribution_status', 'Contribution status'

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    kind = models.CharField(max_length=32, choices=Kind.choices, db_index=True)
    title = models.CharField(max_length=160)
    message = models.CharField(max_length=500)
    target_url = models.CharField(max_length=200, default='/dashboard')
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ('-created_at', '-pk')
        indexes = [
            models.Index(fields=('recipient', 'read_at', '-created_at')),
        ]

    def __str__(self):
        return f'{self.title} for {self.recipient}'


class AuditEvent(models.Model):
    class EntityType(models.TextChoices):
        REPORT = 'report', 'Infrastructure report'
        ORGANISATION_APPLICATION = 'organisation_application', 'Organisation application'
        CAMPAIGN = 'campaign', 'Campaign'
        CONTRIBUTION = 'contribution', 'Contribution'

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_events',
    )
    actor_email = models.EmailField(blank=True)
    action = models.CharField(max_length=80, db_index=True)
    entity_type = models.CharField(max_length=32, choices=EntityType.choices, db_index=True)
    entity_id = models.PositiveBigIntegerField()
    summary = models.CharField(max_length=240)
    details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ('-created_at', '-pk')

    def __str__(self):
        return f'{self.action} ({self.entity_type} {self.entity_id})'
