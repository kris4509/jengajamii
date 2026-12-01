from collections.abc import Mapping
from decimal import Decimal

from rest_framework import serializers

from campaigns.models import Campaign

from .models import Contribution


class ContributionInputSerializer(serializers.ModelSerializer):
    amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal('0.01'),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Contribution
        fields = ('contribution_type', 'amount', 'description')

    def to_internal_value(self, data):
        if not isinstance(data, Mapping):
            return super().to_internal_value(data)
        accepted_fields = {'contribution_type', 'amount', 'description'}
        unexpected_fields = set(data) - accepted_fields
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)

    def validate_description(self, value):
        return value.strip()

    def validate(self, attrs):
        contribution_type = attrs['contribution_type']
        amount = attrs.get('amount')
        description = attrs.get('description', '').strip()
        if contribution_type == Contribution.Type.MONETARY and amount is None:
            raise serializers.ValidationError(
                {'amount': 'Enter the amount you intend to contribute in KES.'}
            )
        if contribution_type != Contribution.Type.MONETARY and amount is not None:
            raise serializers.ValidationError(
                {'amount': 'Amounts are only used for monetary contribution offers.'}
            )
        if contribution_type != Contribution.Type.MONETARY and not description:
            raise serializers.ValidationError(
                {'description': 'Describe the goods, services or volunteer time offered.'}
            )
        return attrs


class CitizenContributionSerializer(serializers.ModelSerializer):
    campaign_id = serializers.IntegerField(read_only=True)
    campaign_title = serializers.CharField(source='campaign.title', read_only=True)
    organisation_name = serializers.CharField(source='campaign.organisation.name', read_only=True)
    campaign_is_public = serializers.SerializerMethodField()
    organisation_email = serializers.SerializerMethodField()

    class Meta:
        model = Contribution
        fields = (
            'id',
            'campaign_id',
            'campaign_title',
            'organisation_name',
            'campaign_is_public',
            'organisation_email',
            'contribution_type',
            'amount',
            'description',
            'status',
            'created_at',
            'updated_at',
            'accepted_at',
            'fulfilled_at',
        )
        read_only_fields = fields

    def get_organisation_email(self, contribution: Contribution) -> str | None:
        if contribution.status not in (
            Contribution.Status.ACCEPTED,
            Contribution.Status.FULFILLED,
        ):
            return None
        return contribution.campaign.organisation.contact_email

    def get_campaign_is_public(self, contribution: Contribution) -> bool:
        return (
            contribution.campaign.status == Campaign.Status.APPROVED
            and contribution.campaign.organisation.status
            == contribution.campaign.organisation.Status.VERIFIED
        )


class OrganisationContributionSerializer(CitizenContributionSerializer):
    contributor_name = serializers.SerializerMethodField()
    contributor_email = serializers.SerializerMethodField()

    class Meta(CitizenContributionSerializer.Meta):
        fields = CitizenContributionSerializer.Meta.fields + (
            'contributor_name',
            'contributor_email',
        )

    def get_contributor_name(self, contribution: Contribution) -> str:
        if contribution.contributor is None:
            return 'Account unavailable'
        return contribution.contributor.get_full_name() or contribution.contributor.email

    def get_contributor_email(self, contribution: Contribution) -> str | None:
        if contribution.contributor is None:
            return None
        return contribution.contributor.email


class ContributionStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=(
            Contribution.Status.ACCEPTED,
            Contribution.Status.DECLINED,
            Contribution.Status.FULFILLED,
        ),
    )

    def to_internal_value(self, data):
        if not isinstance(data, Mapping):
            return super().to_internal_value(data)
        accepted_fields = {'status'}
        unexpected_fields = set(data) - accepted_fields
        if unexpected_fields:
            raise serializers.ValidationError(
                {field: 'Unexpected field.' for field in sorted(unexpected_fields)}
            )
        return super().to_internal_value(data)
