from decimal import Decimal

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from activity.models import Notification
from campaigns.models import Campaign, CampaignCategory
from contributions.models import Contribution
from infrastructure.models import (
    County,
    InfrastructureCategory,
    InfrastructureReport,
    InfrastructureReportStatusHistory,
    Ward,
)
from organisations.models import OrganisationProfile


DEMO_EMAILS = (
    'citizen.demo@jengajamii.test',
    'verifier.demo@jengajamii.test',
    'org.demo@jengajamii.test',
    'admin.demo@jengajamii.test',
)


class Command(BaseCommand):
    help = (
        'Seed fictional demo accounts and sample data for local walkthroughs. '
        'Refuses to run when DEBUG=False unless --allow-non-debug is passed.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--password',
            default='DemoPass!2026',
            help='Password assigned to newly created fictional demo accounts.',
        )
        parser.add_argument(
            '--reset',
            action='store_true',
            help='Delete existing fictional demo records (.test accounts) before reseeding.',
        )
        parser.add_argument(
            '--allow-non-debug',
            action='store_true',
            help='Explicitly allow running when DEBUG=False (never use on live production data).',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG and not options['allow_non_debug']:
            raise CommandError(
                'Refusing to seed demo data when DEBUG=False. '
                'Pass --allow-non-debug only in an explicit staging/demo environment.'
            )

        if options['reset']:
            self._reset_demo_records()

        call_command('seed_reference_data', stdout=self.stdout)
        password: str = options['password']

        citizen = self._get_or_create_user(
            email='citizen.demo@jengajamii.test',
            first_name='Amina',
            last_name='Ochieng',
            role=User.Role.CITIZEN,
            password=password,
        )
        verifier = self._get_or_create_user(
            email='verifier.demo@jengajamii.test',
            first_name='David',
            last_name='Kamau',
            role=User.Role.FIELD_VERIFIER,
            password=password,
        )
        org_user = self._get_or_create_user(
            email='org.demo@jengajamii.test',
            first_name='Faith',
            last_name='Wanjiku',
            role=User.Role.ORGANISATION,
            password=password,
        )
        admin = self._get_or_create_user(
            email='admin.demo@jengajamii.test',
            first_name='Peter',
            last_name='Mwangi',
            role=User.Role.ADMINISTRATOR,
            password=password,
            is_staff=True,
            is_superuser=True,
        )

        nairobi = County.objects.filter(name='Nairobi').first()
        roads_cat = InfrastructureCategory.objects.get(name='Roads & Bridges')
        drainage_cat = InfrastructureCategory.objects.get(name='Drainage & Flood Control')
        water_cat = InfrastructureCategory.objects.get(name='Water & Sanitation')

        westlands_ward = Ward.objects.filter(
            subcounty__county__name='Nairobi',
            name='Kangemi',
        ).first()
        kisumu_ward = Ward.objects.filter(
            subcounty__county__name='Kisumu',
            name='Kondele',
        ).first()
        mombasa_ward = Ward.objects.filter(
            subcounty__county__name='Mombasa',
            name='Tudor',
        ).first()

        self._ensure_report(
            reference='JJ-DEMO-0001',
            reporter=citizen,
            category=drainage_cat,
            ward=kisumu_ward,
            location_detail='Near Kondele Market junction',
            title='Blocked storm culvert causing junction flooding',
            description='Stormwater overflows onto the pedestrian walkway after heavy rain.',
            latitude=Decimal('-0.088600'),
            longitude=Decimal('34.773100'),
            status=InfrastructureReport.Status.VERIFIED,
            is_public=True,
            actor=verifier,
            note='Field check confirmed blocked culvert.',
        )
        self._ensure_report(
            reference='JJ-DEMO-0002',
            reporter=citizen,
            category=roads_cat,
            ward=westlands_ward,
            location_detail='Kangemi access road bridge',
            title='Damaged footbridge planks on school route',
            description='Several timber planks on the pedestrian crossing need replacement.',
            latitude=Decimal('-1.263400'),
            longitude=Decimal('36.748500'),
            status=InfrastructureReport.Status.REFERRED,
            is_public=True,
            actor=admin,
            note='Referred to local roads maintenance team.',
        )
        self._ensure_report(
            reference='JJ-DEMO-0003',
            reporter=citizen,
            category=water_cat,
            ward=mombasa_ward,
            location_detail='Tudor public water kiosk',
            title='Burst main pipe repaired at Tudor kiosk',
            description='Leaking supply pipe was reported and repaired cleanly.',
            latitude=Decimal('-4.043500'),
            longitude=Decimal('39.668200'),
            status=InfrastructureReport.Status.RESOLVED,
            is_public=True,
            actor=admin,
            note='Repair verified and marked resolved.',
        )
        self._ensure_report(
            reference='JJ-DEMO-0004',
            reporter=citizen,
            category=roads_cat,
            ward=westlands_ward,
            location_detail='Near Kangemi bus stage',
            title='Deep pothole forming at bus stage entrance',
            description='Pending initial review in citizen dashboard.',
            latitude=Decimal('-1.264900'),
            longitude=Decimal('36.751200'),
            status=InfrastructureReport.Status.SUBMITTED,
            is_public=False,
            actor=citizen,
            note='Report submitted.',
        )

        org_profile, _ = OrganisationProfile.objects.get_or_create(
            user=org_user,
            defaults={
                'name': 'Amani Community Initiative (Demo)',
                'registration_number': 'CBO-DEMO-2026',
                'description': 'Fictional community-based organisation supporting clean water and school infrastructure.',
                'contact_email': 'contact@amani-demo.test',
                'contact_phone': '+254700000101',
                'website': 'https://example.org',
                'county': nairobi,
                'status': OrganisationProfile.Status.VERIFIED,
                'reviewed_by': admin,
                'reviewed_at': timezone.now(),
            },
        )

        water_camp_cat = CampaignCategory.objects.get(name='Clean Water & Sanitation')
        edu_camp_cat = CampaignCategory.objects.get(name='Education & Schools')

        camp_water, _ = Campaign.objects.get_or_create(
            organisation=org_profile,
            title='Clean Water Tanks for Neighbourhood Schools (Demo)',
            defaults={
                'category': water_camp_cat,
                'county': nairobi,
                'summary': 'Installing two 5,000L rainwater harvesting tanks and filtration taps.',
                'description': 'Fictional demo campaign to illustrate KES targets and direct community support.',
                'target_amount': Decimal('150000.00'),
                'non_cash_needs': '2x 5,000L plastic water tanks, guttering pipes, and plumbing volunteer hours.',
                'status': Campaign.Status.APPROVED,
                'submitted_at': timezone.now(),
                'reviewed_by': admin,
                'reviewed_at': timezone.now(),
            },
        )
        Campaign.objects.get_or_create(
            organisation=org_profile,
            title='Classroom Desk Repairs & Timber Drive (Demo)',
            defaults={
                'category': edu_camp_cat,
                'county': nairobi,
                'summary': 'Repairing 45 primary school desks with volunteer carpenters.',
                'description': 'Fictional demo campaign focusing on non-cash goods and volunteer time.',
                'target_amount': None,
                'non_cash_needs': 'Timber planks, wood varnish, bolts, and 4 weekend carpenter volunteers.',
                'status': Campaign.Status.APPROVED,
                'submitted_at': timezone.now(),
                'reviewed_by': admin,
                'reviewed_at': timezone.now(),
            },
        )

        if not Contribution.objects.filter(campaign=camp_water, contributor=citizen).exists():
            Contribution.objects.create(
                campaign=camp_water,
                contributor=citizen,
                contribution_type=Contribution.Type.MONETARY,
                amount=Decimal('25000.00'),
                description='Direct mobile transfer pledge to organisation.',
                status=Contribution.Status.FULFILLED,
                accepted_at=timezone.now(),
                fulfilled_at=timezone.now(),
            )
            Contribution.objects.create(
                campaign=camp_water,
                contributor=citizen,
                contribution_type=Contribution.Type.VOLUNTEER,
                amount=None,
                description='Available Saturday morning to help with gutter installation.',
                status=Contribution.Status.PENDING,
            )

        if not Notification.objects.filter(recipient=citizen).exists():
            Notification.objects.create(
                recipient=citizen,
                kind=Notification.Kind.REPORT_STATUS,
                title='Infrastructure report status updated',
                message='Report JJ-DEMO-0001 is now verified.',
            )

        self.stdout.write(self.style.SUCCESS('Fictional demo data seeded successfully.'))
        self.stdout.write('Demo accounts (all use the same demo password):')
        for email in DEMO_EMAILS:
            self.stdout.write(f'  - {email}')

    def _reset_demo_records(self):
        demo_users = User.objects.filter(email__in=DEMO_EMAILS)
        Contribution.objects.filter(contributor__in=demo_users).delete()
        Contribution.objects.filter(campaign__organisation__user__in=demo_users).delete()
        InfrastructureReport.objects.filter(reference__startswith='JJ-DEMO-').delete()
        Campaign.objects.filter(organisation__user__in=demo_users).delete()
        OrganisationProfile.objects.filter(user__in=demo_users).delete()
        Notification.objects.filter(recipient__in=demo_users).delete()
        demo_users.delete()
        self.stdout.write('Cleared existing fictional demo records.')

    def _get_or_create_user(
        self,
        *,
        email: str,
        first_name: str,
        last_name: str,
        role: str,
        password: str,
        is_staff: bool = False,
        is_superuser: bool = False,
    ) -> User:
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'first_name': first_name,
                'last_name': last_name,
                'role': role,
                'is_staff': is_staff,
                'is_superuser': is_superuser,
            },
        )
        if created:
            user.set_password(password)
            user.save(update_fields=('password',))
        return user

    def _ensure_report(
        self,
        *,
        reference: str,
        reporter: User,
        category: InfrastructureCategory,
        ward: Ward | None,
        location_detail: str,
        title: str,
        description: str,
        latitude: Decimal,
        longitude: Decimal,
        status: str,
        is_public: bool,
        actor: User,
        note: str,
    ) -> InfrastructureReport:
        report, created = InfrastructureReport.objects.get_or_create(
            reference=reference,
            defaults={
                'reporter': reporter,
                'category': category,
                'ward': ward,
                'location_detail': location_detail,
                'title': title,
                'description': description,
                'latitude': latitude,
                'longitude': longitude,
                'status': status,
                'is_public': is_public,
            },
        )
        if created:
            InfrastructureReportStatusHistory.objects.create(
                report=report,
                previous_status='',
                new_status=status,
                changed_by=actor,
                note=note,
            )
        return report
