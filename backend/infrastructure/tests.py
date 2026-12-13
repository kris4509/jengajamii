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

from activity.models import AuditEvent, Notification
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

    def create_report_with_initial_history(self, status_value=None, is_public=False):
        report_status = status_value or InfrastructureReport.Status.SUBMITTED
        report = InfrastructureReport.objects.create(
            reporter=self.reporter,
            category=self.category,
            ward=self.ward,
            title='Damaged road surface',
            description='A large pothole is affecting traffic.',
            status=report_status,
            is_public=is_public,
        )
        InfrastructureReportStatusHistory.objects.create(
            report=report,
            new_status=report_status,
            changed_by=self.reporter,
            note=(
                'Report submitted.'
                if report_status == InfrastructureReport.Status.SUBMITTED
                else 'Initial status for test.'
            ),
        )
        return report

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

    def test_public_report_list_and_detail_exclude_private_reports_and_uploads(self):
        private_report = self.create_report_with_initial_history()
        public_report = self.create_report_with_initial_history(is_public=True)
        InfrastructureReportImage.objects.create(
            report=public_report,
            image=self.image_upload(),
        )
        client = APIClient()

        list_response = cast(Response, client.get(self.report_url))
        detail_response = cast(
            Response,
            client.get(reverse('infrastructure:report-detail', args=(public_report.pk,))),
        )
        private_detail_response = cast(
            Response,
            client.get(reverse('infrastructure:report-detail', args=(private_report.pk,))),
        )

        self.assertEqual(list_response.status_code, status.HTTP_200_OK)
        public_reports = response_list(list_response)
        self.assertEqual(len(public_reports), 1)
        self.assertEqual(public_reports[0]['reference'], public_report.reference)
        self.assertNotIn('reporter', public_reports[0])
        self.assertNotIn('images', public_reports[0])
        self.assertEqual(detail_response.status_code, status.HTTP_200_OK)
        detail_data = response_mapping(detail_response)
        self.assertNotIn('reporter', detail_data)
        self.assertNotIn('images', detail_data)
        self.assertEqual(private_detail_response.status_code, status.HTTP_404_NOT_FOUND)

    def test_public_report_filters_search_and_reject_invalid_values(self):
        county = self.ward.subcounty.county
        subcounty = self.ward.subcounty
        public_report = InfrastructureReport.objects.create(
            reporter=self.reporter,
            category=self.category,
            ward=self.ward,
            title='Published bridge repair',
            description='A damaged bridge near the market.',
            is_public=True,
        )
        InfrastructureCategory.objects.create(name='Water supply')
        other_county = County.objects.create(code='001', name='Mombasa')
        other_subcounty = SubCounty.objects.create(county=other_county, name='Nyali')
        other_ward = Ward.objects.create(subcounty=other_subcounty, name='Mkomani')
        InfrastructureReport.objects.create(
            reporter=self.reporter,
            category=InfrastructureCategory.objects.get(name='Water supply'),
            ward=other_ward,
            title='Water pipe leak',
            description='A pipe is leaking near the market.',
            is_public=True,
        )
        client = APIClient()
        filtered_response = cast(
            Response,
            client.get(
                self.report_url,
                {
                    'search': 'bridge',
                    'category': self.category.pk,
                    'status': InfrastructureReport.Status.SUBMITTED,
                    'county': county.pk,
                    'subcounty': subcounty.pk,
                    'ward': self.ward.pk,
                },
            ),
        )
        invalid_response = cast(
            Response,
            client.get(self.report_url, {'status': 'not-a-status'}),
        )

        self.assertEqual(filtered_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [report['reference'] for report in response_list(filtered_response)],
            [public_report.reference],
        )
        self.assertEqual(invalid_response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_citizen_report_dashboard_shows_only_owned_reports_and_status_history(self):
        private_report = self.create_report_with_initial_history()
        public_report = self.create_report_with_initial_history(is_public=True)
        verifier = User.objects.create_user(
            email='dashboard-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        private_report.status = InfrastructureReport.Status.UNDER_REVIEW
        private_report.save(update_fields=('status',))
        InfrastructureReportStatusHistory.objects.create(
            report=private_report,
            previous_status=InfrastructureReport.Status.SUBMITTED,
            new_status=InfrastructureReport.Status.UNDER_REVIEW,
            changed_by=verifier,
            note='Review started.',
        )
        other_reporter = User.objects.create_user(
            email='other-dashboard-reporter@example.org',
            password='A-strong-password-42',
        )
        other_report = InfrastructureReport.objects.create(
            reporter=other_reporter,
            category=self.category,
            ward=self.ward,
            title='Another citizen report',
            description='This report belongs to another citizen.',
        )
        InfrastructureReportStatusHistory.objects.create(
            report=other_report,
            new_status=InfrastructureReport.Status.SUBMITTED,
            changed_by=other_reporter,
            note='Report submitted.',
        )
        InfrastructureReportImage.objects.create(
            report=private_report,
            image=self.image_upload(),
        )

        response = cast(
            Response,
            self.api_client.get(reverse('infrastructure:my-report-list')),
        )
        anonymous_response = cast(
            Response,
            APIClient().get(reverse('infrastructure:my-report-list')),
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        reports = response_list(response)
        reports_by_id = {report['id']: report for report in reports}
        self.assertEqual(set(reports_by_id), {private_report.pk, public_report.pk})
        private_data = reports_by_id[private_report.pk]
        self.assertEqual(private_data['status'], InfrastructureReport.Status.UNDER_REVIEW)
        self.assertNotIn('reporter', private_data)
        self.assertNotIn('images', private_data)
        history = cast(list[dict[str, object]], private_data['status_history'])
        self.assertEqual(len(history), 2)
        self.assertEqual(history[0]['new_status'], InfrastructureReport.Status.SUBMITTED)
        self.assertEqual(history[1]['previous_status'], InfrastructureReport.Status.SUBMITTED)
        self.assertEqual(history[1]['new_status'], InfrastructureReport.Status.UNDER_REVIEW)
        self.assertEqual(history[1]['note'], 'Review started.')
        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)

    def test_moderation_list_is_limited_to_verifiers_and_administrators(self):
        self.create_report_with_initial_history()
        verified_report = self.create_report_with_initial_history(
            InfrastructureReport.Status.VERIFIED,
        )
        anonymous_response = cast(
            Response,
            APIClient().get(reverse('infrastructure:moderation-report-list')),
        )
        citizen_response = cast(
            Response,
            self.api_client.get(reverse('infrastructure:moderation-report-list')),
        )
        verifier = User.objects.create_user(
            email='moderation-list-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        self.api_client.force_authenticate(user=verifier)
        verifier_response = cast(
            Response,
            self.api_client.get(reverse('infrastructure:moderation-report-list')),
        )

        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(citizen_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(verifier_response.status_code, status.HTTP_200_OK)
        reports = response_list(verifier_response)
        verified_data = next(
            report for report in reports if report['id'] == verified_report.pk
        )
        self.assertFalse(verified_data['is_public'])
        self.assertTrue(verified_data['publication_eligible'])
        self.assertEqual(
            verified_data['allowed_transitions'],
            [InfrastructureReport.Status.REFERRED, InfrastructureReport.Status.RESOLVED],
        )
        self.assertIsInstance(verified_data['status_history'], list)
        self.assertNotIn('reporter', verified_data)
        self.assertNotIn('images', verified_data)

    def test_only_administrators_can_publish_reports(self):
        report = self.create_report_with_initial_history(
            InfrastructureReport.Status.VERIFIED,
        )
        publication_url = reverse(
            'infrastructure:report-publication',
            args=(report.pk,),
        )
        anonymous_response = cast(
            Response,
            APIClient().patch(publication_url, {'is_public': True}, format='json'),
        )
        citizen_response = cast(
            Response,
            self.api_client.patch(publication_url, {'is_public': True}, format='json'),
        )
        verifier = User.objects.create_user(
            email='publication-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        self.api_client.force_authenticate(user=verifier)
        verifier_response = cast(
            Response,
            self.api_client.patch(publication_url, {'is_public': True}, format='json'),
        )
        administrator = User.objects.create_user(
            email='publication-administrator@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )
        self.api_client.force_authenticate(user=administrator)
        missing_publication_flag = cast(
            Response,
            self.api_client.patch(publication_url, {}, format='json'),
        )
        published_response = cast(
            Response,
            self.api_client.patch(publication_url, {'is_public': True}, format='json'),
        )
        unpublished_response = cast(
            Response,
            self.api_client.patch(publication_url, {'is_public': False}, format='json'),
        )

        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(citizen_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(verifier_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(missing_publication_flag.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(published_response.status_code, status.HTTP_200_OK)
        self.assertTrue(response_mapping(published_response)['is_public'])
        self.assertEqual(unpublished_response.status_code, status.HTTP_200_OK)
        self.assertFalse(response_mapping(unpublished_response)['is_public'])

    def test_publication_is_restricted_to_verified_referred_and_resolved_statuses(self):
        administrator = User.objects.create_user(
            email='publication-eligibility-administrator@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )
        self.api_client.force_authenticate(user=administrator)

        for report_status in (
            InfrastructureReport.Status.SUBMITTED,
            InfrastructureReport.Status.UNDER_REVIEW,
            InfrastructureReport.Status.REJECTED,
        ):
            with self.subTest(report_status=report_status):
                report = self.create_report_with_initial_history(report_status)
                response = cast(
                    Response,
                    self.api_client.patch(
                        reverse('infrastructure:report-publication', args=(report.pk,)),
                        {'is_public': True},
                        format='json',
                    ),
                )
                report.refresh_from_db()
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertFalse(report.is_public)

        for report_status in (
            InfrastructureReport.Status.VERIFIED,
            InfrastructureReport.Status.REFERRED,
            InfrastructureReport.Status.RESOLVED,
        ):
            with self.subTest(report_status=report_status):
                report = self.create_report_with_initial_history(report_status)
                response = cast(
                    Response,
                    self.api_client.patch(
                        reverse('infrastructure:report-publication', args=(report.pk,)),
                        {'is_public': True},
                        format='json',
                    ),
                )
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                report.refresh_from_db()
                self.assertTrue(report.is_public)
                repeated_publication = cast(
                    Response,
                    self.api_client.patch(
                        reverse('infrastructure:report-publication', args=(report.pk,)),
                        {'is_public': True},
                        format='json',
                    ),
                )
                self.assertEqual(repeated_publication.status_code, status.HTTP_200_OK)
                self.assertEqual(
                    AuditEvent.objects.filter(
                        action='report.publication_changed',
                        entity_id=report.pk,
                    ).count(),
                    1,
                )

    def test_report_publication_requires_csrf(self):
        report = self.create_report_with_initial_history(
            InfrastructureReport.Status.VERIFIED,
        )
        administrator = User.objects.create_user(
            email='publication-csrf-administrator@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(administrator)
        csrf_response = cast(Response, client.get(reverse('accounts:csrf')))
        csrf_token = response_mapping(csrf_response)['csrfToken']
        self.assertIsInstance(csrf_token, str)
        publication_url = reverse(
            'infrastructure:report-publication',
            args=(report.pk,),
        )

        rejected = cast(
            Response,
            client.patch(publication_url, {'is_public': True}, format='json'),
        )
        accepted = cast(
            Response,
            client.patch(
                publication_url,
                {'is_public': True},
                format='json',
                HTTP_X_CSRFTOKEN=csrf_token,
            ),
        )

        self.assertEqual(rejected.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(accepted.status_code, status.HTTP_200_OK)

    def test_field_verifier_and_administrator_transitions_record_actor_and_history(self):
        report = self.create_report_with_initial_history()
        transition_url = reverse('infrastructure:report-status', args=(report.pk,))
        verifier = User.objects.create_user(
            email='verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        administrator = User.objects.create_user(
            email='administrator@example.org',
            password='A-strong-password-42',
            role=User.Role.ADMINISTRATOR,
        )

        self.api_client.force_authenticate(user=verifier)
        review_response = cast(
            Response,
            self.api_client.patch(
                transition_url,
                {'status': InfrastructureReport.Status.UNDER_REVIEW, 'note': 'Review started.'},
                format='json',
            ),
        )

        self.assertEqual(review_response.status_code, status.HTTP_200_OK)
        review_data = response_mapping(review_response)
        review_history = cast(dict[str, object], review_data['history'])
        self.assertEqual(review_data['status'], InfrastructureReport.Status.UNDER_REVIEW)
        self.assertEqual(review_history['previous_status'], InfrastructureReport.Status.SUBMITTED)
        self.assertEqual(review_history['new_status'], InfrastructureReport.Status.UNDER_REVIEW)
        self.assertEqual(review_history['changed_by'], verifier.pk)
        self.assertEqual(review_history['note'], 'Review started.')

        self.api_client.force_authenticate(user=administrator)
        verification_response = cast(
            Response,
            self.api_client.patch(
                transition_url,
                {'status': InfrastructureReport.Status.VERIFIED},
                format='json',
            ),
        )

        self.assertEqual(verification_response.status_code, status.HTTP_200_OK)
        report.refresh_from_db()
        self.assertEqual(report.status, InfrastructureReport.Status.VERIFIED)
        self.assertEqual(
            InfrastructureReportStatusHistory.objects.filter(report=report).count(),
            3,
        )
        self.assertEqual(
            Notification.objects.filter(
                recipient=self.reporter,
                kind=Notification.Kind.REPORT_STATUS,
            ).count(),
            2,
        )
        audit_events = AuditEvent.objects.filter(
            entity_type=AuditEvent.EntityType.REPORT,
            entity_id=report.pk,
            action='report.status_changed',
        )
        self.assertEqual(audit_events.count(), 2)
        self.assertSetEqual(
            set(audit_events.values_list('actor_email', flat=True)),
            {verifier.email, administrator.email},
        )
        verification_history = InfrastructureReportStatusHistory.objects.get(
            report=report,
            new_status=InfrastructureReport.Status.VERIFIED,
        )
        self.assertEqual(verification_history.previous_status, InfrastructureReport.Status.UNDER_REVIEW)
        self.assertEqual(verification_history.changed_by, administrator)
        self.assertEqual(verification_history.note, '')

    def test_citizens_and_organisations_cannot_transition_report_status(self):
        report = self.create_report_with_initial_history()
        transition_url = reverse('infrastructure:report-status', args=(report.pk,))
        anonymous_response = cast(
            Response,
            APIClient().patch(
                transition_url,
                {'status': InfrastructureReport.Status.UNDER_REVIEW},
                format='json',
            ),
        )

        self.assertEqual(anonymous_response.status_code, status.HTTP_403_FORBIDDEN)
        for role, email in (
            (User.Role.CITIZEN, 'status-citizen@example.org'),
            (User.Role.ORGANISATION, 'status-organisation@example.org'),
        ):
            with self.subTest(role=role):
                user = User.objects.create_user(
                    email=email,
                    password='A-strong-password-42',
                    role=role,
                )
                self.api_client.force_authenticate(user=user)
                response = cast(
                    Response,
                    self.api_client.patch(
                        transition_url,
                        {'status': InfrastructureReport.Status.UNDER_REVIEW},
                        format='json',
                    ),
                )
                self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        report.refresh_from_db()
        self.assertEqual(report.status, InfrastructureReport.Status.SUBMITTED)
        self.assertEqual(InfrastructureReportStatusHistory.objects.filter(report=report).count(), 1)

    def test_invalid_transitions_and_unexpected_fields_do_not_change_report(self):
        report = self.create_report_with_initial_history()
        transition_url = reverse('infrastructure:report-status', args=(report.pk,))
        verifier = User.objects.create_user(
            email='invalid-transition-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        self.api_client.force_authenticate(user=verifier)

        skipped_transition = cast(
            Response,
            self.api_client.patch(
                transition_url,
                {'status': InfrastructureReport.Status.VERIFIED},
                format='json',
            ),
        )
        self.assertEqual(skipped_transition.status_code, status.HTTP_400_BAD_REQUEST)
        unexpected_field = cast(
            Response,
            self.api_client.patch(
                transition_url,
                {'status': InfrastructureReport.Status.UNDER_REVIEW, 'is_public': True},
                format='json',
            ),
        )
        self.assertEqual(unexpected_field.status_code, status.HTTP_400_BAD_REQUEST)

        report.refresh_from_db()
        self.assertEqual(report.status, InfrastructureReport.Status.SUBMITTED)
        self.assertEqual(InfrastructureReportStatusHistory.objects.filter(report=report).count(), 1)

    def test_resolved_and_rejected_reports_are_terminal(self):
        verifier = User.objects.create_user(
            email='terminal-transition-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        self.api_client.force_authenticate(user=verifier)

        for terminal_status in (
            InfrastructureReport.Status.RESOLVED,
            InfrastructureReport.Status.REJECTED,
        ):
            with self.subTest(terminal_status=terminal_status):
                report = self.create_report_with_initial_history(terminal_status)
                transition_url = reverse('infrastructure:report-status', args=(report.pk,))
                response = cast(
                    Response,
                    self.api_client.patch(
                        transition_url,
                        {'status': InfrastructureReport.Status.UNDER_REVIEW},
                        format='json',
                    ),
                )

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                report.refresh_from_db()
                self.assertEqual(report.status, terminal_status)
                self.assertEqual(
                    InfrastructureReportStatusHistory.objects.filter(report=report).count(),
                    1,
                )

    def test_all_documented_status_transitions_are_allowed(self):
        verifier = User.objects.create_user(
            email='workflow-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        self.api_client.force_authenticate(user=verifier)
        allowed_transitions = (
            (InfrastructureReport.Status.SUBMITTED, InfrastructureReport.Status.UNDER_REVIEW),
            (InfrastructureReport.Status.SUBMITTED, InfrastructureReport.Status.REJECTED),
            (InfrastructureReport.Status.UNDER_REVIEW, InfrastructureReport.Status.VERIFIED),
            (InfrastructureReport.Status.UNDER_REVIEW, InfrastructureReport.Status.REFERRED),
            (InfrastructureReport.Status.UNDER_REVIEW, InfrastructureReport.Status.REJECTED),
            (InfrastructureReport.Status.VERIFIED, InfrastructureReport.Status.REFERRED),
            (InfrastructureReport.Status.VERIFIED, InfrastructureReport.Status.RESOLVED),
            (InfrastructureReport.Status.REFERRED, InfrastructureReport.Status.RESOLVED),
        )

        for previous_status, new_status in allowed_transitions:
            with self.subTest(previous_status=previous_status, new_status=new_status):
                report = self.create_report_with_initial_history(previous_status)
                response = cast(
                    Response,
                    self.api_client.patch(
                        reverse('infrastructure:report-status', args=(report.pk,)),
                        {'status': new_status},
                        format='json',
                    ),
                )

                self.assertEqual(response.status_code, status.HTTP_200_OK)
                history = InfrastructureReportStatusHistory.objects.get(
                    report=report,
                    new_status=new_status,
                )
                self.assertEqual(history.previous_status, previous_status)
                self.assertEqual(history.changed_by, verifier)

    def test_status_transition_requires_csrf(self):
        report = self.create_report_with_initial_history()
        verifier = User.objects.create_user(
            email='csrf-verifier@example.org',
            password='A-strong-password-42',
            role=User.Role.FIELD_VERIFIER,
        )
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(verifier)
        csrf_response = cast(Response, client.get(reverse('accounts:csrf')))
        csrf_token = response_mapping(csrf_response)['csrfToken']
        transition_url = reverse('infrastructure:report-status', args=(report.pk,))

        rejected = cast(
            Response,
            client.patch(
                transition_url,
                {'status': InfrastructureReport.Status.UNDER_REVIEW},
                format='json',
            ),
        )
        accepted = cast(
            Response,
            client.patch(
                transition_url,
                {'status': InfrastructureReport.Status.UNDER_REVIEW},
                format='json',
                HTTP_X_CSRFTOKEN=csrf_token,
            ),
        )

        self.assertEqual(rejected.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(accepted.status_code, status.HTTP_200_OK)


class SeedManagementCommandTests(TestCase):
    def test_seed_demo_data_refuses_when_debug_is_false(self):
        from django.core.management import call_command
        from django.core.management.base import CommandError
        from django.test import override_settings

        with override_settings(DEBUG=False):
            with self.assertRaises(CommandError):
                call_command('seed_demo_data')

    def test_seed_demo_data_is_idempotent_in_debug_mode(self):
        from io import StringIO
        from django.core.management import call_command
        from django.test import override_settings

        with override_settings(DEBUG=True):
            call_command('seed_demo_data', stdout=StringIO())
            call_command('seed_demo_data', stdout=StringIO())

        self.assertEqual(County.objects.count(), 47)
        self.assertEqual(
            InfrastructureReport.objects.filter(reference__startswith='JJ-DEMO-').count(),
            4,
        )
        self.assertTrue(User.objects.filter(email='citizen.demo@jengajamii.test').exists())


class NakuruLocationHierarchyTests(APITestCase):
    def test_nakuru_has_11_subcounties_and_55_wards_and_preserves_existing_reports(self):
        from io import StringIO
        from django.core.management import call_command

        call_command('seed_reference_data', stdout=StringIO())

        nakuru = County.objects.get(name='Nakuru')
        subcounties_response = self.client.get(
            reverse('infrastructure:subcounties', args=(nakuru.pk,)),
        )
        self.assertEqual(subcounties_response.status_code, status.HTTP_200_OK)
        subcounties = subcounties_response.json()
        self.assertEqual(len(subcounties), 11)

        expected_counts = {
            'Bahati': 5,
            'Gilgil': 5,
            'Kuresoi North': 4,
            'Kuresoi South': 4,
            'Molo': 4,
            'Naivasha': 8,
            'Nakuru Town East': 5,
            'Nakuru Town West': 6,
            'Njoro': 6,
            'Rongai': 5,
            'Subukia': 3,
        }
        self.assertEqual(
            {item['name'] for item in subcounties},
            set(expected_counts.keys()),
        )

        total_wards = 0
        for subcounty in subcounties:
            wards_response = self.client.get(
                reverse('infrastructure:wards', args=(subcounty['id'],)),
            )
            self.assertEqual(wards_response.status_code, status.HTTP_200_OK)
            wards = wards_response.json()
            self.assertEqual(len(wards), expected_counts[subcounty['name']])
            total_wards += len(wards)
        self.assertEqual(total_wards, 55)

        # Create an existing report with an original Nakuru ward and re-run seed_reference_data
        reporter = User.objects.create_user(
            email='nakuru-reporter@example.org',
            password='StrongPassword!2026',
        )
        category = InfrastructureCategory.objects.get(name='Roads & Bridges')
        original_ward = Ward.objects.get(
            subcounty__county=nakuru,
            subcounty__name='Nakuru Town East',
            name='Flamingo',
        )
        existing_report = InfrastructureReport.objects.create(
            reporter=reporter,
            category=category,
            ward=original_ward,
            location_detail='Section 58 junction near Flamingo',
            title='Blocked drainage at junction',
            description='Existing report before reseed.',
        )

        # Idempotent reseed must not duplicate wards or alter existing reports
        call_command('seed_reference_data', stdout=StringIO())
        existing_report.refresh_from_db()
        self.assertEqual(existing_report.ward_id, original_ward.pk)
        self.assertEqual(Ward.objects.filter(subcounty__county=nakuru).count(), 55)

        # Submit a new report using one of the newly added Nakuru sub-counties/wards
        njoro_ward = Ward.objects.get(
            subcounty__county=nakuru,
            subcounty__name='Njoro',
            name='Mau Narok',
        )
        self.client.force_authenticate(user=reporter)
        create_response = self.client.post(
            reverse('infrastructure:report-list'),
            {
                'category': category.pk,
                'ward': njoro_ward.pk,
                'location_detail': 'Mau Narok trading centre bridge',
                'title': 'Damaged culvert near bridge',
                'description': 'Water spilling over road edge.',
                'latitude': '-0.600000',
                'longitude': '35.983333',
            },
            format='json',
        )
        self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)
        created = InfrastructureReport.objects.get(pk=create_response.json()['id'])
        self.assertEqual(created.ward_id, njoro_ward.pk)
        self.assertEqual(created.ward.subcounty.name, 'Njoro')
        self.assertEqual(created.ward.subcounty.county.name, 'Nakuru')
        self.assertEqual(created.location_detail, 'Mau Narok trading centre bridge')
