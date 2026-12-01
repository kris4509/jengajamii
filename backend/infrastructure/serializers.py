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
