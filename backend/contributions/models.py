from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q

from campaigns.models import Campaign


class Contribution(models.Model):
    class Type(models.TextChoices):
        MONETARY = 'monetary', 'Monetary'
        GOODS = 'goods', 'Goods'
        SERVICES = 'services', 'Services'
        VOLUNTEER = 'volunteer', 'Volunteer time'

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending organisation response'
        ACCEPTED = 'accepted', 'Accepted'
        FULFILLED = 'fulfilled', 'Fulfilled'
        DECLINED = 'declined', 'Declined'
        WITHDRAWN = 'withdrawn', 'Withdrawn'

    campaign = models.ForeignKey(
        Campaign,
        on_delete=models.PROTECT,
        related_name='contributions',
    )
    contributor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='contributions',
    )
    contribution_type = models.CharField(max_length=10, choices=Type.choices, db_index=True)
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal('0.01'))],
        help_text='Informational KES pledge. Payment is arranged directly with the organisation.',
    )
    description = models.TextField(blank=True)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    fulfilled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ('-created_at',)
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(contribution_type='monetary', amount__gt=0)
                    | (
                        ~Q(contribution_type='monetary')
                        & Q(amount__isnull=True)
                    )
                ),
                name='contribution_amount_matches_type',
            ),
        ]

    def __str__(self):
        return f'{self.contribution_type} contribution to {self.campaign}'
