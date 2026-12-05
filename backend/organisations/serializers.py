
from collections.abc import Mapping

from rest_framework import serializers

from accounts.models import User
from infrastructure.models import County

from .models import OrganisationProfile


class OrganisationApplicationInputSerializer(serializers.ModelSerializer):
    county = serializers.PrimaryKeyRelatedField(
        queryset=County.objects.filter(is_active=True),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = OrganisationProfile
        fields = (
            'name',
            'registration_number',
            'description',
            'contact_email',
            'contact_phone',
            'website',
            'county',
        )
        extra_kwargs = {
            'registration_number': {'required': False, 'allow_blank': True},
            'website': {'required': False, 'allow_blank': True},
        }

    def to_internal_value(self, data):
        if not isinstance(data, Mapping):
            return super().to_internal_value(data)
        unexpected_fields = set(data) - set(self.fields)
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)

    def validate(self, attrs):
        if self.instance is not None and not attrs:
            raise serializers.ValidationError('Provide at least one field to update.')
        return attrs

    def update(self, instance, validated_data):
        is_resubmission = instance.status == OrganisationProfile.Status.REJECTED
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if is_resubmission:
            instance.status = OrganisationProfile.Status.PENDING
            instance.review_note = ''
            instance.reviewed_at = None
            instance.reviewed_by = None
        instance.save()
        return instance


class OrganisationProfileSerializer(serializers.ModelSerializer):
    county_name = serializers.CharField(source='county.name', read_only=True, allow_null=True)

    class Meta:
        model = OrganisationProfile
        fields = (
            'id',
            'name',
            'registration_number',
            'description',
            'contact_email',
            'contact_phone',
            'website',
            'county',
            'county_name',
            'status',
            'review_note',
            'submitted_at',
            'reviewed_at',
        )
        read_only_fields = fields


class PublicOrganisationSerializer(serializers.ModelSerializer):
    county_name = serializers.CharField(source='county.name', read_only=True, allow_null=True)

    class Meta:
        model = OrganisationProfile
        fields = ('id', 'name', 'description', 'website', 'county_name')
        read_only_fields = fields


class OrganisationReviewQueueSerializer(OrganisationProfileSerializer):
    applicant_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta(OrganisationProfileSerializer.Meta):
        fields = OrganisationProfileSerializer.Meta.fields + ('applicant_email',)


class OrganisationDecisionSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrganisationProfile
        fields = ('status', 'review_note')
        extra_kwargs = {'review_note': {'required': False, 'allow_blank': True}}

    def to_internal_value(self, data):
        if not isinstance(data, Mapping):
            return super().to_internal_value(data)
        accepted_fields = {'status', 'review_note'}
        unexpected_fields = set(data) - accepted_fields
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)

    def validate_status(self, status_value):
        allowed_statuses = (
            OrganisationProfile.Status.VERIFIED,
            OrganisationProfile.Status.REJECTED,
        )
        if status_value not in allowed_statuses:
            raise serializers.ValidationError('Choose verified or rejected.')
        if (
            self.instance is None
            or self.instance.status != OrganisationProfile.Status.PENDING
        ):
            raise serializers.ValidationError('Only pending applications can be reviewed.')
        return status_value

    def validate(self, attrs):
        review_note = attrs.get('review_note', '').strip()
        if attrs['status'] == OrganisationProfile.Status.REJECTED and not review_note:
            raise serializers.ValidationError(
                {'review_note': 'Provide a reason when rejecting an application.'}
            )
        attrs['review_note'] = review_note
        return attrs

    def update(self, instance, validated_data):
        instance.status = validated_data['status']
        instance.review_note = validated_data.get('review_note', '')
        instance.reviewed_by = validated_data['reviewed_by']
        instance.reviewed_at = validated_data['reviewed_at']
        instance.save(
            update_fields=(
                'status',
                'review_note',
                'reviewed_by',
                'reviewed_at',
                'updated_at',
            )
        )
        if instance.status == OrganisationProfile.Status.VERIFIED:
            if instance.user.role == User.Role.CITIZEN:
                instance.user.role = User.Role.ORGANISATION
                instance.user.save(update_fields=('role',))
        return instance
