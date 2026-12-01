from io import BytesIO
import tempfile
from decimal import Decimal
from typing import cast

from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.response import Response
from rest_framework.test import APIClient, APITestCase

from accounts.models import User

from .models import (
    County,
    InfrastructureCategory,
    InfrastructureReport,
    InfrastructureReportImage,
    InfrastructureReportStatusHistory,
    SubCounty,
    Ward,
)
from .serializers import MAX_REPORT_IMAGE_SIZE_BYTES


def response_mapping(response: Response) -> dict[str, object]:
    if not isinstance(response.data, dict):
        raise AssertionError('Expected a JSON object in the response.')
    return cast(dict[str, object], response.data)


def response_list(response: Response) -> list[dict[str, object]]:
    if not isinstance(response.data, list):
        raise AssertionError('Expected a JSON list in the response.')
    return cast(list[dict[str, object]], response.data)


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


class InfrastructureApiTests(APITestCase):
    def setUp(self):
        media_directory = tempfile.TemporaryDirectory()
        self.addCleanup(media_directory.cleanup)
        media_override = override_settings(MEDIA_ROOT=media_directory.name)
        media_override.enable()
        self.addCleanup(media_override.disable)

        self.reporter = User.objects.create_user(
            email='report-api@example.org',
            password='A-strong-password-42',
        )
        self.category = InfrastructureCategory.objects.create(name='Road damage')
        county = County.objects.create(code='047', name='Nairobi')
        subcounty = SubCounty.objects.create(county=county, name='Westlands')
        self.ward = Ward.objects.create(subcounty=subcounty, name='Kitisuru')
        self.api_client = APIClient()
        self.api_client.force_authenticate(user=self.reporter)
        self.report_url = reverse('infrastructure:report-list')
        self.report_data = {
            'category': self.category.pk,
            'ward': self.ward.pk,
            'location_detail': 'Near the community school',
            'title': 'Damaged road surface',
            'description': 'A large pothole is affecting traffic.',
            'latitude': '1.234500',
            'longitude': '36.789000',
        }

    @staticmethod
    def image_upload(image_format='PNG', filename=None, include_metadata=False):
        mime_types = {
            'JPEG': 'image/jpeg',
            'PNG': 'image/png',
            'WEBP': 'image/webp',
        }
        buffer = BytesIO()
        image = Image.new('RGB', (4, 4), (30, 80, 120))
        save_options = {}
        if include_metadata:
            exif = Image.Exif()
            exif[270] = 'metadata retained for test'
            save_options['exif'] = exif
        image.save(buffer, format=image_format, **save_options)
        extension = {'JPEG': 'jpg', 'PNG': 'png', 'WEBP': 'webp'}[image_format]
        return SimpleUploadedFile(
            filename or f'report.{extension}',
            buffer.getvalue(),
            content_type=mime_types[image_format],
        )

    def test_reference_data_lists_are_public_and_filter_inactive_records(self):
        inactive_category = InfrastructureCategory.objects.create(
            name='Inactive category',
            is_active=False,
        )
        inactive_county = County.objects.create(
            code='001',
            name='Inactive County',
            is_active=False,
        )
        client = APIClient()

        categories_response = cast(
            Response,
            client.get(reverse('infrastructure:categories')),
        )
        counties_response = cast(
            Response,
            client.get(reverse('infrastructure:counties')),
        )
        subcounties_response = cast(
            Response,
            client.get(reverse('infrastructure:subcounties', args=(self.ward.subcounty.county.pk,))),
        )
        wards_response = cast(
            Response,
            client.get(reverse('infrastructure:wards', args=(self.ward.subcounty.pk,))),
        )
        inactive_county_response = cast(
            Response,
            client.get(reverse('infrastructure:subcounties', args=(inactive_county.pk,))),
        )

        self.assertEqual(categories_response.status_code, status.HTTP_200_OK)
        category_results = response_list(categories_response)
        self.assertEqual([item['name'] for item in category_results], ['Road damage'])
        self.assertNotIn(inactive_category.name, str(category_results))
        self.assertEqual(counties_response.status_code, status.HTTP_200_OK)
        self.assertEqual([item['name'] for item in response_list(counties_response)], ['Nairobi'])
        self.assertEqual(response_list(subcounties_response)[0]['name'], 'Westlands')
        self.assertEqual(response_list(wards_response)[0]['name'], 'Kitisuru')
        self.assertEqual(inactive_county_response.status_code, status.HTTP_404_NOT_FOUND)

    def test_authenticated_report_submission_records_initial_status_and_images(self):
        uploads = [
            self.image_upload('JPEG', include_metadata=True),
            self.image_upload('PNG'),
            self.image_upload('WEBP'),
        ]
        response = cast(
            Response,
            self.api_client.post(
                self.report_url,
                {**self.report_data, 'images': uploads},
                format='multipart',
            ),
        )

        response_data = response_mapping(response)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response_data)
        reference = response_data['reference']
        self.assertIsInstance(reference, str)
        report = InfrastructureReport.objects.get(reference=reference)
        self.assertEqual(report.reporter, self.reporter)
        self.assertEqual(report.status, InfrastructureReport.Status.SUBMITTED)
        self.assertFalse(report.is_public)
        self.assertEqual(InfrastructureReportImage.objects.filter(report=report).count(), 3)
        history = InfrastructureReportStatusHistory.objects.get(report=report)
        self.assertEqual(
            history.new_status,
            InfrastructureReport.Status.SUBMITTED,
        )
        self.assertNotIn('images', response_data)
        self.assertNotIn('reporter', response_data)

        stored_image = list(
            InfrastructureReportImage.objects.filter(report=report).order_by('pk')
        )[0]
        self.assertNotIn('report.jpg', stored_image.image.name)
        with stored_image.image.open('rb') as image_file:
            with Image.open(image_file) as image:
                self.assertEqual(image.getexif().get(270), 'metadata retained for test')

    def test_report_submission_requires_authentication_and_rejects_privileged_fields(self):
        anonymous_client = APIClient()
        unauthenticated = cast(
            Response,
            anonymous_client.post(
                self.report_url,
                self.report_data,
                format='multipart',
            ),
        )
        self.assertEqual(unauthenticated.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(InfrastructureReport.objects.exists())

        attempted_escalation = cast(
            Response,
            self.api_client.post(
                self.report_url,
                {**self.report_data, 'status': 'verified', 'is_public': 'true'},
                format='multipart',
            ),
        )
        escalation_data = response_mapping(attempted_escalation)
        self.assertEqual(attempted_escalation.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('status', escalation_data)
        self.assertIn('is_public', escalation_data)
        self.assertFalse(InfrastructureReport.objects.exists())

    def test_report_validation_rejects_invalid_location_and_inactive_category(self):
        missing_location = cast(
            Response,
            self.api_client.post(
                self.report_url,
                {
                    **self.report_data,
                    'ward': '',
                    'location_detail': '',
                    'latitude': '',
                    'longitude': '',
                },
                format='multipart',
            ),
        )
        self.assertEqual(missing_location.status_code, status.HTTP_400_BAD_REQUEST)

        partial_coordinates = cast(
            Response,
            self.api_client.post(
                self.report_url,
                {**self.report_data, 'longitude': ''},
                format='multipart',
            ),
        )
        self.assertEqual(partial_coordinates.status_code, status.HTTP_400_BAD_REQUEST)

        self.category.is_active = False
        self.category.save(update_fields=('is_active',))
        inactive_category = cast(
            Response,
            self.api_client.post(
                self.report_url,
                self.report_data,
                format='multipart',
            ),
        )
        self.assertEqual(inactive_category.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(InfrastructureReport.objects.exists())

    def test_upload_validation_enforces_size_format_and_count(self):
        valid_png = self.image_upload('PNG').read()
        oversized_upload = SimpleUploadedFile(
            'oversized.png',
            valid_png + (b'x' * (MAX_REPORT_IMAGE_SIZE_BYTES + 1 - len(valid_png))),
            content_type='image/png',
        )
        oversized_response = cast(
            Response,
            self.api_client.post(
                self.report_url,
                {**self.report_data, 'images': [oversized_upload]},
                format='multipart',
            ),
        )
        self.assertEqual(oversized_response.status_code, status.HTTP_400_BAD_REQUEST)

        invalid_image = SimpleUploadedFile(
            'not-an-image.jpg',
            b'not an image',
            content_type='image/jpeg',
        )
        invalid_response = cast(
            Response,
            self.api_client.post(
                self.report_url,
                {**self.report_data, 'images': [invalid_image]},
                format='multipart',
            ),
        )
        self.assertEqual(invalid_response.status_code, status.HTTP_400_BAD_REQUEST)

        too_many_images = cast(
            Response,
            self.api_client.post(
                self.report_url,
                {
                    **self.report_data,
                    'images': [self.image_upload() for _ in range(6)],
                },
                format='multipart',
            ),
        )
        self.assertEqual(too_many_images.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(InfrastructureReport.objects.exists())

    def test_authenticated_submission_requires_csrf(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(self.reporter)
        csrf_response = cast(Response, client.get(reverse('accounts:csrf')))
        csrf_token = response_mapping(csrf_response)['csrfToken']
        self.assertIsInstance(csrf_token, str)

        rejected = cast(
            Response,
            client.post(self.report_url, self.report_data, format='multipart'),
        )
        accepted = cast(
            Response,
            client.post(
                self.report_url,
                self.report_data,
                format='multipart',
                HTTP_X_CSRFTOKEN=csrf_token,
            ),
        )

        self.assertEqual(rejected.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(accepted.status_code, status.HTTP_201_CREATED)
