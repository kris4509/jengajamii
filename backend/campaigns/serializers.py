from collections.abc import Mapping
from decimal import Decimal

from rest_framework import serializers

from infrastructure.models import County

from .models import Campaign, CampaignCategory


class CampaignCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = CampaignCategory
        fields = ('id', 'name', 'description')


class CampaignInputSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category = serializers.PrimaryKeyRelatedField(
        queryset=CampaignCategory.objects.filter(is_active=True),
    )
    county = serializers.PrimaryKeyRelatedField(
        queryset=County.objects.filter(is_active=True),
        required=False,
        allow_null=True,
    )
    target_amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal('0.01'),
        required=False,
        allow_null=True,
    )
    county_name = serializers.CharField(source='county.name', read_only=True, allow_null=True)

    class Meta:
        model = Campaign
        fields = (
            'id',
            'title',
            'summary',
            'description',
            'category',
            'category_name',
            'county',
            'county_name',
            'target_amount',
            'non_cash_needs',
            'status',
            'review_note',
            'created_at',
            'updated_at',
            'submitted_at',
            'reviewed_at',
        )
        read_only_fields = (
            'id',
            'category_name',
            'county_name',
            'status',
            'review_note',
            'created_at',
            'updated_at',
            'submitted_at',
            'reviewed_at',
        )

    def to_internal_value(self, data):
        if not isinstance(data, Mapping):
            return super().to_internal_value(data)
        accepted_fields = {
            'title',
            'summary',
            'description',
            'category',
            'county',
            'target_amount',
            'non_cash_needs',
        }
        unexpected_fields = set(data) - accepted_fields
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)

    def validate(self, attrs):
        if self.instance is not None:
            if self.instance.status == Campaign.Status.PENDING:
                raise serializers.ValidationError(
                    'Pending campaigns cannot be edited while under review.'
                )
            if not attrs:
                raise serializers.ValidationError('Provide at least one field to update.')

        target_amount = attrs.get(
            'target_amount',
            self.instance.target_amount if self.instance is not None else None,
        )
        non_cash_needs = attrs.get(
            'non_cash_needs',
            self.instance.non_cash_needs if self.instance is not None else '',
        ).strip()
        if target_amount is None and not non_cash_needs:
            raise serializers.ValidationError(
                'Provide an informational monetary target or describe non-cash needs.'
            )
        return attrs

    def update(self, instance, validated_data):
        was_reviewed = instance.status in (
            Campaign.Status.APPROVED,
            Campaign.Status.REJECTED,
        )
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if was_reviewed:
            instance.status = Campaign.Status.DRAFT
            instance.review_note = ''
            instance.reviewed_by = None
            instance.reviewed_at = None
            instance.submitted_at = None
        instance.save()
        return instance


class CampaignOwnerSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    county_name = serializers.CharField(source='county.name', read_only=True, allow_null=True)

    class Meta:
        model = Campaign
        fields = (
            'id',
            'title',
            'summary',
            'description',
            'category',
            'category_name',
            'county',
            'county_name',
            'target_amount',
            'non_cash_needs',
            'status',
            'review_note',
            'created_at',
            'updated_at',
            'submitted_at',
            'reviewed_at',
        )
        read_only_fields = fields


class PublicCampaignSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    county_name = serializers.CharField(source='county.name', read_only=True, allow_null=True)
    organisation_name = serializers.CharField(source='organisation.name', read_only=True)
    organisation_website = serializers.CharField(source='organisation.website', read_only=True)
    fulfilled_monetary_amount = serializers.DecimalField(
        max_digits=16,
        decimal_places=2,
        read_only=True,
    )
    fulfilled_contribution_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Campaign
        fields = (
            'id',
            'title',
            'summary',
            'description',
            'category_name',
            'county_name',
            'organisation_name',
            'organisation_website',
            'target_amount',
            'non_cash_needs',
            'fulfilled_monetary_amount',
            'fulfilled_contribution_count',
            'created_at',
            'updated_at',
        )
        read_only_fields = fields


class CampaignReviewQueueSerializer(CampaignOwnerSerializer):
    organisation_email = serializers.EmailField(source='organisation.user.email', read_only=True)

    class Meta(CampaignOwnerSerializer.Meta):
        fields = CampaignOwnerSerializer.Meta.fields + ('organisation_email',)


class CampaignDecisionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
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
        if status_value not in (Campaign.Status.APPROVED, Campaign.Status.REJECTED):
            raise serializers.ValidationError('Choose approved or rejected.')
        if (
            self.instance is None
            or self.instance.status != Campaign.Status.PENDING
        ):
            raise serializers.ValidationError('Only pending campaigns can be reviewed.')
        return status_value

    def validate(self, attrs):
        review_note = attrs.get('review_note', '').strip()
        if attrs['status'] == Campaign.Status.REJECTED and not review_note:
            raise serializers.ValidationError(
                {'review_note': 'Provide a reason when rejecting a campaign.'}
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
        return instance
