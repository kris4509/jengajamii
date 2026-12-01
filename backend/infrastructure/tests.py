from decimal import Decimal

from django.db import IntegrityError, transaction
from django.test import TestCase

from accounts.models import User

from .models import (
    County,
    InfrastructureCategory,
    InfrastructureReport,
    InfrastructureReportStatusHistory,
    SubCounty,
    Ward,
)


class InfrastructureLocationTests(TestCase):
    def setUp(self):
        self.county = County.objects.create(code='047', name='Nairobi')
        self.subcounty = SubCounty.objects.create(county=self.county, name='Westlands')

    def test_location_hierarchy_and_display_names(self):
        ward = Ward.objects.create(subcounty=self.subcounty, name='Kitisuru')

        self.assertEqual(str(self.subcounty), 'Westlands, Nairobi')
        self.assertEqual(str(ward), 'Kitisuru, Westlands, Nairobi')
        self.assertEqual(ward.subcounty.county, self.county)

    def test_ward_names_are_unique_within_a_subcounty(self):
        Ward.objects.create(subcounty=self.subcounty, name='Kitisuru')

        with self.assertRaises(IntegrityError), transaction.atomic():
            Ward.objects.create(subcounty=self.subcounty, name='Kitisuru')


class InfrastructureReportTests(TestCase):
    def setUp(self):
        self.reporter = User.objects.create_user(
            email='reporter@example.org',
            password='A-strong-password-42',
        )
        self.category = InfrastructureCategory.objects.create(name='Road damage')
        county = County.objects.create(code='047', name='Nairobi')
        subcounty = SubCounty.objects.create(county=county, name='Westlands')
        self.ward = Ward.objects.create(subcounty=subcounty, name='Kitisuru')

    def test_report_defaults_to_private_submitted_state_and_generates_reference(self):
        report = InfrastructureReport.objects.create(
            reporter=self.reporter,
            category=self.category,
            ward=self.ward,
            title='Damaged road surface',
            description='A large pothole is affecting traffic.',
        )

        self.assertRegex(report.reference, r'^JJ-\d{4}-[A-F0-9]{12}$')
        self.assertEqual(report.status, InfrastructureReport.Status.SUBMITTED)
        self.assertFalse(report.is_public)
        self.assertEqual(report.ward, self.ward)
        self.assertEqual(str(report), f'{report.reference}: Damaged road surface')

    def test_report_coordinates_must_be_complete_and_within_range(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            InfrastructureReport.objects.create(
                reporter=self.reporter,
                category=self.category,
                title='Invalid coordinates',
                description='Latitude was supplied without longitude.',
                latitude=Decimal('1.000000'),
            )

        with self.assertRaises(IntegrityError), transaction.atomic():
            InfrastructureReport.objects.create(
                reporter=self.reporter,
                category=self.category,
                title='Out-of-range coordinates',
                description='Latitude is outside the valid range.',
                latitude=Decimal('91.000000'),
                longitude=Decimal('37.000000'),
            )

    def test_status_history_is_related_to_report_and_actor(self):
        report = InfrastructureReport.objects.create(
            reporter=self.reporter,
            category=self.category,
            title='Blocked drain',
            description='Drain is blocked after heavy rain.',
        )
        history = InfrastructureReportStatusHistory.objects.create(
            report=report,
            new_status=InfrastructureReport.Status.SUBMITTED,
            changed_by=self.reporter,
            note='Initial submission',
        )

        self.assertEqual(InfrastructureReportStatusHistory.objects.get(report=report), history)
        self.assertEqual(history.changed_by, self.reporter)
