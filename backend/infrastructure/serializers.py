from collections.abc import Mapping
import warnings

from PIL import Image, UnidentifiedImageError
from django.db import transaction
from rest_framework import serializers

from .models import (
    County,
    InfrastructureCategory,
    InfrastructureReport,
    InfrastructureReportImage,
    InfrastructureReportStatusHistory,
    SubCounty,
    Ward,
)


MAX_REPORT_IMAGES = 5
MAX_REPORT_IMAGE_SIZE_BYTES = 5 * 1024 * 1024
ALLOWED_REPORT_IMAGE_FORMATS = frozenset({'JPEG', 'PNG', 'WEBP'})
REPORT_STATUS_TRANSITIONS = {
    InfrastructureReport.Status.SUBMITTED: frozenset({
        InfrastructureReport.Status.UNDER_REVIEW,
        InfrastructureReport.Status.REJECTED,
    }),
    InfrastructureReport.Status.UNDER_REVIEW: frozenset({
        InfrastructureReport.Status.VERIFIED,
        InfrastructureReport.Status.REFERRED,
        InfrastructureReport.Status.REJECTED,
    }),
    InfrastructureReport.Status.VERIFIED: frozenset({
        InfrastructureReport.Status.REFERRED,
        InfrastructureReport.Status.RESOLVED,
    }),
    InfrastructureReport.Status.REFERRED: frozenset({
        InfrastructureReport.Status.RESOLVED,
    }),
}
PUBLICATION_ELIGIBLE_STATUSES = frozenset({
    InfrastructureReport.Status.VERIFIED,
    InfrastructureReport.Status.REFERRED,
    InfrastructureReport.Status.RESOLVED,
})


class ReportImageField(serializers.ImageField):
    def to_internal_value(self, data):
        size = getattr(data, 'size', None)
        if isinstance(size, int) and size > MAX_REPORT_IMAGE_SIZE_BYTES:
            raise serializers.ValidationError('Each image must be no larger than 5 MiB.')
        return super().to_internal_value(data)


def validate_report_image(uploaded_file):
    if uploaded_file.size > MAX_REPORT_IMAGE_SIZE_BYTES:
        raise serializers.ValidationError('Each image must be no larger than 5 MiB.')

    try:
        uploaded_file.seek(0)
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(uploaded_file) as image:
                if image.format not in ALLOWED_REPORT_IMAGE_FORMATS:
                    raise serializers.ValidationError('Only JPEG, PNG, and WebP images are supported.')
                image.verify()
    except (
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
        OSError,
        SyntaxError,
        UnidentifiedImageError,
        ValueError,
    ) as error:
        raise serializers.ValidationError('Upload a valid JPEG, PNG, or WebP image.') from error
    finally:
        uploaded_file.seek(0)

    return uploaded_file


class InfrastructureCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = InfrastructureCategory
        fields = ('id', 'name', 'description')


class CountySerializer(serializers.ModelSerializer):
    class Meta:
        model = County
        fields = ('id', 'code', 'name')


class SubCountySerializer(serializers.ModelSerializer):
    class Meta:
        model = SubCounty
        fields = ('id', 'name')


class WardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ward
        fields = ('id', 'name')


class InfrastructureReportCreateSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    ward_name = serializers.CharField(source='ward.name', read_only=True, allow_null=True)
    images = serializers.ListField(
        child=ReportImageField(validators=[validate_report_image]),
        required=False,
        write_only=True,
        max_length=MAX_REPORT_IMAGES,
    )

    class Meta:
        model = InfrastructureReport
        fields = (
            'id',
            'reference',
            'category',
            'category_name',
            'ward',
            'ward_name',
            'location_detail',
            'title',
            'description',
            'latitude',
            'longitude',
            'status',
            'is_public',
            'submitted_at',
            'updated_at',
            'images',
        )
        read_only_fields = (
            'id',
            'reference',
            'category_name',
            'ward_name',
            'status',
            'is_public',
            'submitted_at',
            'updated_at',
        )
        extra_kwargs = {
            'category': {
                'queryset': InfrastructureCategory.objects.filter(is_active=True),
            },
            'ward': {
                'queryset': Ward.objects.filter(subcounty__county__is_active=True),
                'required': False,
                'allow_null': True,
            },
        }

    def to_internal_value(self, data):
        if not isinstance(data, Mapping):
            return super().to_internal_value(data)
        accepted_fields = {
            'category',
            'ward',
            'location_detail',
            'title',
            'description',
            'latitude',
            'longitude',
            'images',
        }
        unexpected_fields = set(data) - accepted_fields
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)

    def validate(self, attrs):
        latitude = attrs.get('latitude')
        longitude = attrs.get('longitude')
        if (latitude is None) != (longitude is None):
            raise serializers.ValidationError(
                {'latitude': 'Provide both latitude and longitude coordinates.'}
            )

        ward = attrs.get('ward')
        location_detail = attrs.get('location_detail', '').strip()
        if not ward and not location_detail and latitude is None:
            raise serializers.ValidationError(
                {'location_detail': 'Provide a ward, a landmark, or coordinates.'}
            )
        return attrs

    def create(self, validated_data):
        uploaded_images = validated_data.pop('images', [])
        reporter = validated_data.pop('reporter')

        with transaction.atomic():
            report = InfrastructureReport.objects.create(
                reporter=reporter,
                **validated_data,
            )
            InfrastructureReportStatusHistory.objects.create(
                report=report,
                new_status=report.status,
                changed_by=reporter,
                note='Report submitted.',
            )
            for uploaded_image in uploaded_images:
                InfrastructureReportImage.objects.create(
                    report=report,
                    image=uploaded_image,
                )

        return report


class InfrastructureReportFiltersSerializer(serializers.Serializer):
    search = serializers.CharField(required=False, allow_blank=True, max_length=200)
    category = serializers.IntegerField(required=False, min_value=1)
    status = serializers.ChoiceField(
        choices=InfrastructureReport.Status.choices,
        required=False,
    )
    county = serializers.IntegerField(required=False, min_value=1)
    subcounty = serializers.IntegerField(required=False, min_value=1)
    ward = serializers.IntegerField(required=False, min_value=1)


class PublicInfrastructureReportSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    ward_name = serializers.CharField(source='ward.name', read_only=True, allow_null=True)
    subcounty_name = serializers.SerializerMethodField()
    county_name = serializers.SerializerMethodField()

    class Meta:
        model = InfrastructureReport
        fields = (
            'id',
            'reference',
            'category',
            'category_name',
            'ward',
            'ward_name',
            'subcounty_name',
            'county_name',
            'location_detail',
            'title',
            'description',
            'latitude',
            'longitude',
            'status',
            'submitted_at',
        )
        read_only_fields = fields

    def get_subcounty_name(self, report):
        return report.ward.subcounty.name if report.ward else None

    def get_county_name(self, report):
        return report.ward.subcounty.county.name if report.ward else None


class InfrastructureReportStatusHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = InfrastructureReportStatusHistory
        fields = ('previous_status', 'new_status', 'note', 'changed_at')
        read_only_fields = fields


class CitizenInfrastructureReportSerializer(PublicInfrastructureReportSerializer):
    status_history = InfrastructureReportStatusHistorySerializer(many=True, read_only=True)

    class Meta(PublicInfrastructureReportSerializer.Meta):
        fields = PublicInfrastructureReportSerializer.Meta.fields + ('status_history',)


class InfrastructureReportModerationSerializer(PublicInfrastructureReportSerializer):
    is_public = serializers.BooleanField(read_only=True)
    status_history = InfrastructureReportStatusHistorySerializer(many=True, read_only=True)
    allowed_transitions = serializers.SerializerMethodField()
    publication_eligible = serializers.SerializerMethodField()

    class Meta(PublicInfrastructureReportSerializer.Meta):
        fields = PublicInfrastructureReportSerializer.Meta.fields + (
            'is_public',
            'status_history',
            'allowed_transitions',
            'publication_eligible',
        )

    def get_allowed_transitions(self, report):
        allowed_statuses = REPORT_STATUS_TRANSITIONS.get(report.status, frozenset())
        return [
            choice[0]
            for choice in InfrastructureReport.Status.choices
            if choice[0] in allowed_statuses
        ]

    def get_publication_eligible(self, report):
        return report.status in PUBLICATION_ELIGIBLE_STATUSES


class InfrastructureReportPublicationSerializer(serializers.ModelSerializer):
    is_public = serializers.BooleanField(required=True)

    class Meta:
        model = InfrastructureReport
        fields = ('is_public',)

    def to_internal_value(self, data):
        if not isinstance(data, Mapping):
            return super().to_internal_value(data)
        unexpected_fields = set(data) - {'is_public'}
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)

    def validate_is_public(self, is_public):
        if (
            is_public
            and self.instance is not None
            and self.instance.status not in PUBLICATION_ELIGIBLE_STATUSES
        ):
            raise serializers.ValidationError(
                'Only verified, referred, or resolved reports can be published.'
            )
        return is_public


class InfrastructureReportStatusTransitionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=InfrastructureReport.Status.choices)
    note = serializers.CharField(required=False, allow_blank=True, default='')

    def to_internal_value(self, data):
        if not isinstance(data, Mapping):
            return super().to_internal_value(data)
        accepted_fields = {'status', 'note'}
        unexpected_fields = set(data) - accepted_fields
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)

    def validate_status(self, new_status):
        assert self.instance is not None
        allowed_statuses = REPORT_STATUS_TRANSITIONS.get(self.instance.status, frozenset())
        if new_status not in allowed_statuses:
            raise serializers.ValidationError(
                f'Cannot transition a report from {self.instance.get_status_display()} '
                f'to {dict(InfrastructureReport.Status.choices)[new_status]}.'
            )
        return new_status

    def update(self, instance, validated_data):
        previous_status = instance.status
        instance.status = validated_data['status']
        instance.save(update_fields=('status', 'updated_at'))
        return InfrastructureReportStatusHistory.objects.create(
            report=instance,
            previous_status=previous_status,
            new_status=instance.status,
            changed_by=validated_data['changed_by'],
            note=validated_data['note'],
        )
