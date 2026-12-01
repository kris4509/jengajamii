import uuid
from pathlib import Path

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


def generate_report_reference():
    return f'JJ-{timezone.now():%Y}-{uuid.uuid4().hex[:12].upper()}'


def report_image_upload_path(instance, _filename):
    extension = Path(_filename).suffix.lower()
    if extension not in {'.jpg', '.jpeg', '.png', '.webp'}:
        extension = ''
    return f'infrastructure/reports/{instance.report_id}/{uuid.uuid4().hex}{extension}'


class InfrastructureCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('sort_order', 'name')
        verbose_name_plural = 'infrastructure categories'

    def __str__(self):
        return self.name


class County(models.Model):
    code = models.CharField(
        max_length=3,
        unique=True,
        validators=[RegexValidator(r'^\d{3}$', 'County codes must use three digits.')],
    )
    name = models.CharField(max_length=100, unique=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ('name',)

    def __str__(self):
        return self.name


class SubCounty(models.Model):
    county = models.ForeignKey(County, on_delete=models.CASCADE, related_name='subcounties')
    name = models.CharField(max_length=100)

    class Meta:
        ordering = ('county__name', 'name')
        constraints = [
            models.UniqueConstraint(
                fields=('county', 'name'),
                name='infra_subcounty_name_uniq',
            ),
        ]
        verbose_name = 'sub-county'
        verbose_name_plural = 'sub-counties'

    def __str__(self):
        return f'{self.name}, {self.county.name}'


class Ward(models.Model):
    subcounty = models.ForeignKey(SubCounty, on_delete=models.CASCADE, related_name='wards')
    name = models.CharField(max_length=100)

    class Meta:
        ordering = ('subcounty__county__name', 'subcounty__name', 'name')
        constraints = [
            models.UniqueConstraint(
                fields=('subcounty', 'name'),
                name='infra_ward_name_uniq',
            ),
        ]

    def __str__(self):
        return f'{self.name}, {self.subcounty}'


class InfrastructureReport(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = 'submitted', 'Submitted'
        UNDER_REVIEW = 'under_review', 'Under review'
        VERIFIED = 'verified', 'Verified'
        REFERRED = 'referred', 'Referred'
        RESOLVED = 'resolved', 'Resolved'
        REJECTED = 'rejected', 'Rejected'

    reference = models.CharField(
        max_length=20,
        unique=True,
        default=generate_report_reference,
        editable=False,
    )
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='infrastructure_reports',
    )
    category = models.ForeignKey(
        InfrastructureCategory,
        on_delete=models.PROTECT,
        related_name='reports',
    )
    ward = models.ForeignKey(
        Ward,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='reports',
    )
    location_detail = models.CharField(max_length=255, blank=True)
    title = models.CharField(max_length=160)
    description = models.TextField()
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        validators=[MinValueValidator(-90), MaxValueValidator(90)],
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        validators=[MinValueValidator(-180), MaxValueValidator(180)],
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.SUBMITTED,
        db_index=True,
    )
    is_public = models.BooleanField(default=False, db_index=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-submitted_at',)
        indexes = [
            models.Index(fields=('status', 'submitted_at'), name='infra_status_created_idx'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(latitude__isnull=True, longitude__isnull=True)
                    | (
                        Q(latitude__isnull=False, longitude__isnull=False)
                        & Q(latitude__gte=-90, latitude__lte=90)
                        & Q(longitude__gte=-180, longitude__lte=180)
                    )
                ),
                name='infra_report_coordinates_valid',
            ),
        ]

    def __str__(self):
        return f'{self.reference}: {self.title}'


class InfrastructureReportStatusHistory(models.Model):
    report = models.ForeignKey(
        InfrastructureReport,
        on_delete=models.CASCADE,
        related_name='status_history',
    )
    previous_status = models.CharField(
        max_length=20,
        choices=InfrastructureReport.Status.choices,
        blank=True,
    )
    new_status = models.CharField(max_length=20, choices=InfrastructureReport.Status.choices)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='infrastructure_report_status_changes',
    )
    note = models.TextField(blank=True)
    changed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('changed_at', 'pk')
        verbose_name = 'infrastructure report status history'
        verbose_name_plural = 'infrastructure report status histories'

    def __str__(self):
        return f'{self.report.reference}: {self.new_status}'


class InfrastructureReportImage(models.Model):
    report = models.ForeignKey(
        InfrastructureReport,
        on_delete=models.CASCADE,
        related_name='images',
    )
    image = models.ImageField(upload_to=report_image_upload_path)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('uploaded_at', 'pk')

    def __str__(self):
        return f'Image for {self.report.reference}'
