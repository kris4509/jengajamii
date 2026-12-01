from django.conf import settings
from django.db import models

from infrastructure.models import County


class OrganisationProfile(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending review'
        VERIFIED = 'verified', 'Verified'
        REJECTED = 'rejected', 'Rejected'

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='organisation_profile',
    )
    name = models.CharField(max_length=180)
    registration_number = models.CharField(max_length=100, blank=True)
    description = models.TextField()
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=30)
    website = models.URLField(blank=True)
    county = models.ForeignKey(
        County,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='organisations',
    )
    status = models.CharField(
        max_length=12,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    review_note = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_organisation_profiles',
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-submitted_at',)
        verbose_name = 'organisation profile'
        verbose_name_plural = 'organisation profiles'

    def __str__(self):
        return self.name
