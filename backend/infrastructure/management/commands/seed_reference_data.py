from django.core.management.base import BaseCommand
from django.db import transaction

from campaigns.models import CampaignCategory
from infrastructure.models import County, InfrastructureCategory, SubCounty, Ward


KENYAN_COUNTIES = [
    ('001', 'Mombasa'),
    ('002', 'Kwale'),
    ('003', 'Kilifi'),
    ('004', 'Tana River'),
    ('005', 'Lamu'),
    ('006', 'Taita-Taveta'),
    ('007', 'Garissa'),
    ('008', 'Wajir'),
    ('009', 'Mandera'),
    ('010', 'Marsabit'),
    ('011', 'Isiolo'),
    ('012', 'Meru'),
    ('013', 'Tharaka-Nithi'),
    ('014', 'Embu'),
    ('015', 'Kitui'),
    ('016', 'Machakos'),
    ('017', 'Makueni'),
    ('018', 'Nyandarua'),
    ('019', 'Nyeri'),
    ('020', 'Kirinyaga'),
    ('021', "Murang'a"),
    ('022', 'Kiambu'),
    ('023', 'Turkana'),
    ('024', 'West Pokot'),
    ('025', 'Samburu'),
    ('026', 'Trans-Nzoia'),
    ('027', 'Uasin Gishu'),
    ('028', 'Elgeyo-Marakwet'),
    ('029', 'Nandi'),
    ('030', 'Baringo'),
    ('031', 'Laikipia'),
    ('032', 'Nakuru'),
    ('033', 'Narok'),
    ('034', 'Kajiado'),
    ('035', 'Kericho'),
    ('036', 'Bomet'),
    ('037', 'Kakamega'),
    ('038', 'Vihiga'),
    ('039', 'Bungoma'),
    ('040', 'Busia'),
    ('041', 'Siaya'),
    ('042', 'Kisumu'),
    ('043', 'Homa Bay'),
    ('044', 'Migori'),
    ('045', 'Kisii'),
    ('046', 'Nyamira'),
    ('047', 'Nairobi'),
]

SUBCOUNTIES_AND_WARDS = {
    'Nairobi': {
        'Westlands': ['Kitisuru', 'Parklands/Highridge', 'Karura', 'Kangemi', 'Mountain View'],
        'Dagoretti North': ['Kilimani', 'Kawangware', 'Gatina', 'Kileleshwa', 'Kabiro'],
        'Langata': ['Karen', 'Nairobi West', 'Mugumo-ini', 'South C', 'Nyayo Highrise'],
        'Kibra': ['Laini Saba', 'Lindi', 'Makina', 'Woodley/Kenyatta Golf Course', 'Sarangombe'],
        'Embakasi East': ['Upper Savanna', 'Lower Savanna', 'Embakasi', 'Utawala', 'Mihango'],
        'Kasarani': ['Clay City', 'Mwiki', 'Kasarani', 'Njiru', 'Ruai'],
    },
    'Mombasa': {
        'Mvita': ['Mji Wa Kale/Makadara', 'Tudor', 'Tononoka', 'Shimanzi/Ganjoni', 'Majengo'],
        'Nyali': ['Frere Town', 'Ziwa La Ngombe', 'Mkomani', 'Kongowea', 'Kadzandani'],
        'Likoni': ['Mtongwe', 'Shika Adabu', 'Bofu', 'Likoni', 'Timbwani'],
    },
    'Kisumu': {
        'Kisumu Central': ['Railways', 'Migosi', 'Shaurimoyo Kaloleni', 'Market Milimani', 'Kondele', 'Nyalenda B'],
        'Kisumu East': ['Kajulu', 'Kolwa East', 'Manyatta B', 'Nyalenda A', 'Kolwa Central'],
    },
    'Nakuru': {
        'Bahati': ['Dundori', 'Kabatini', 'Kiamaina', 'Lanet/Umoja', 'Bahati'],
        'Gilgil': ['Gilgil', 'Elementaita', 'Mbaruk/Eburu', 'Malewa West', 'Murindat'],
        'Kuresoi North': ['Kiptororo', 'Nyota', 'Sirikwa', 'Kamara'],
        'Kuresoi South': ['Amalo', 'Keringet', 'Kiptagich', 'Tinet'],
        'Molo': ['Mariashoni', 'Elburgon', 'Turi', 'Molo'],
        'Naivasha': ['Biashara', 'Hells Gate', 'Lake View', 'Maiella', 'Mai Mahiu', 'Olkaria', 'Naivasha East', 'Viwandani'],
        'Nakuru Town East': ['Biashara', 'Kivumbini', 'Flamingo', 'Menengai', 'Nakuru East'],
        'Nakuru Town West': ['Barut', 'London', 'Kaptembwo', 'Kapkures', 'Rhoda', 'Shaabab'],
        'Njoro': ['Mau Narok', 'Mauche', 'Kihingo', 'Nessuit', 'Lare', 'Njoro'],
        'Rongai': ['Menengai West', 'Soin', 'Visoi', 'Mosop', 'Solai'],
        'Subukia': ['Subukia', 'Waseges', 'Kabazi'],
    },
    'Uasin Gishu': {
        'Ainabkoi': ['Kapsoya', 'Kaptagat', 'Ainabkoi/Olare'],
        'Kapseret': ['Simat/Kapseret', 'Kipkenyo', 'Ngeria', 'Megun', 'Langas'],
    },
    'Kiambu': {
        'Thika Town': ['Township', 'Kamenu', 'Hospital', 'Gatuanyaga', 'Ngoliba'],
        'Ruiru': ['Gitothua', 'Biashara', 'Gatongora', 'Kahawa Sukari', 'Kahawa Wendani', 'Kiuu'],
    },
    'Machakos': {
        'Machakos Town': ['Kalama', 'Mua', 'Mutituni', 'Machakos Central', 'Mumbuni North'],
        'Mavoko': ['Athi River', 'Kinanie', 'Muthwani', 'Syokimau/Mulolongo'],
    },
    'Kajiado': {
        'Kajiado North': ['Olkeri', 'Ongata Rongai', 'Nkaimurunya', 'Oloolua', 'Ngong'],
    },
    'Nyeri': {
        'Nyeri Town': ['Kiganjo/Mathari', 'Rware', 'Gatitu/Muruguru', 'Ruringu', 'Kamakwa/Mukaro'],
    },
    'Kilifi': {
        'Kilifi North': ['Tezo', 'Sokoni', 'Kibarani', 'Dabaso', 'Matsangoni', 'Watamu'],
    },
    'Kakamega': {
        'Lurambi': ['Butsotso East', 'Butsotso South', 'Butsotso Central', 'Sheywe', 'Mahiakalo', 'Shirere'],
    },
}

INFRASTRUCTURE_CATEGORIES = [
    (1, 'Roads & Bridges', 'Potholes, damaged tarmac, unpaved access roads, footbridges and culverts.'),
    (2, 'Drainage & Flood Control', 'Blocked storm drains, broken culverts, and recurring neighbourhood flooding.'),
    (3, 'Water & Sanitation', 'Burst water pipes, dry community water points, and sanitation hazards.'),
    (4, 'Street Lighting & Power', 'Non-functioning streetlights, dark pedestrian corridors, and downed poles.'),
    (5, 'Schools & Education Facilities', 'Damaged classrooms, perimeter walls, or unsafe public school infrastructure.'),
    (6, 'Health Facilities', 'Access roads, water, or structural concerns affecting public clinics and dispensaries.'),
    (7, 'Public Markets & Spaces', 'Market sheds, waste collection points, and shared community grounds.'),
]

CAMPAIGN_CATEGORIES = [
    (1, 'Clean Water & Sanitation', 'Community boreholes, water tanks, filtration, and hygiene initiatives.'),
    (2, 'Education & Schools', 'Classroom repairs, desks, learning materials, and school meal support.'),
    (3, 'Health & Medical Support', 'Clinic supplies, maternal care kits, and community health outreach.'),
    (4, 'Community Infrastructure', 'Locally led repairs for footbridges, drainage, and shared facilities.'),
    (5, 'Disaster Relief & Resilience', 'Flood response, emergency supplies, and neighbourhood preparedness.'),
    (6, 'Youth & Livelihoods', 'Skills training, tools, and community-based economic resilience.'),
]


class Command(BaseCommand):
    help = 'Seed Kenyan counties, representative sub-counties/wards, and reference categories idempotently.'

    @transaction.atomic
    def handle(self, *args, **options):
        counties_by_name: dict[str, County] = {}
        created_counties = 0
        for code, name in KENYAN_COUNTIES:
            county, created = County.objects.get_or_create(
                code=code,
                defaults={'name': name, 'is_active': True},
            )
            counties_by_name[name] = county
            if created:
                created_counties += 1

        created_subcounties = 0
        created_wards = 0
        for county_name, subcounties in SUBCOUNTIES_AND_WARDS.items():
            county = counties_by_name[county_name]
            for subcounty_name, wards in subcounties.items():
                subcounty, sc_created = SubCounty.objects.get_or_create(
                    county=county,
                    name=subcounty_name,
                )
                if sc_created:
                    created_subcounties += 1
                for ward_name in wards:
                    _, w_created = Ward.objects.get_or_create(
                        subcounty=subcounty,
                        name=ward_name,
                    )
                    if w_created:
                        created_wards += 1

        created_infra_cats = 0
        for sort_order, name, description in INFRASTRUCTURE_CATEGORIES:
            _, created = InfrastructureCategory.objects.get_or_create(
                name=name,
                defaults={
                    'description': description,
                    'sort_order': sort_order,
                    'is_active': True,
                },
            )
            if created:
                created_infra_cats += 1

        created_camp_cats = 0
        for sort_order, name, description in CAMPAIGN_CATEGORIES:
            _, created = CampaignCategory.objects.get_or_create(
                name=name,
                defaults={
                    'description': description,
                    'sort_order': sort_order,
                    'is_active': True,
                },
            )
            if created:
                created_camp_cats += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Reference data ready: +{created_counties} counties, '
                f'+{created_subcounties} sub-counties, +{created_wards} wards, '
                f'+{created_infra_cats} infrastructure categories, +{created_camp_cats} campaign categories.'
            )
        )
