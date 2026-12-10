# JengaJamii Project Status

## Project overview

JengaJamii is an independent community platform for reporting infrastructure concerns and coordinating verified community assistance.

## Current development status

- **Current phase:** Phase 10 - Deployment and Demonstration (Production Config, Demo Seed & Docs Complete; Live Hosting Pending)
- **Last completed task:** Production settings (`check --deploy` clean), `seed_demo_data`, and deployment/walkthrough guide
- **Next task:** Deploy to target hosting environment with production credentials
- **Overall completion estimate:** 95%

## Completed functionality

- Git initialized and connected to the project GitHub remote.
- React/TypeScript/Vite and Django REST foundations.
- Responsive branded homepage and module navigation.
- Custom email-based user model with citizen, organisation, field-verifier and administrator roles.
- Citizen registration, login, logout and authenticated current-user API.
- CSRF-protected session authentication and secure Django password hashing.
- Profile editing for first name, last name and phone number; email and role remain immutable through the user endpoint.
- Generic password-reset requests, emailed frontend link and single-use password reset tokens.
- Django admin role assignment and a protected citizen account page.
- Infrastructure category, county/sub-county/ward, report and status-history models with an initial migration.
- Authenticated report submission, category/location lookup APIs, initial status-history entries and validated image uploads.
- Controlled report transitions for field verifiers and administrators, with actor, optional note and atomic history recording.
- Public report list/detail APIs, search and category/status/location filters, and a Leaflet map limited to explicitly published reports.
- Authenticated report dashboard showing each user's private submissions and status history.
- Verifier/administrator report status moderation and administrator-only publication after verification.
- Citizen organisation applications, administrator-only approval/rejection, account promotion after approval, applicant resubmission after rejection, and a public list limited to verified profiles.
- Verified organisations can create, edit, submit and resubmit campaigns; administrators can approve or reject pending campaigns, and edits to approved campaigns hide them until reapproval.
- Public campaign list and detail pages show only approved campaigns from verified organisations and omit applicant contact and review information.
- Campaigns describe informational KES targets and/or non-cash needs; the platform does not process or hold funds.
- Explore Communities lists searchable, administrator-verified organisations.
- Impact displays live counts and recent activity for published reports and approved campaigns, without presenting activity as completed outcomes or funds raised.
- Help provides reporting and campaign guidance, FAQs and the emergency-service disclaimer.
- Citizen contribution offers for monetary pledges, goods, services and volunteer time; private contribution history and pending-offer withdrawal.
- Verified organisations can accept, decline and fulfil their campaign offers. Contact details remain private to the contributor and campaign-owning organisation for coordination.
- Public campaign and Impact progress shows only organisation-reported fulfilled totals and counts; the platform never processes or holds funds.
- Authenticated backend AI assistant with English and Kiswahili guidance, report and organisation campaign drafting, provider configuration/failure handling and role restrictions.
- Recent interface additions: responsive mobile navigation, branded community illustrations, a persistent EN/SW selector for translated navigation and homepage content, and reusable accessible toast feedback. Translation is partial; most forms and dashboards remain English.
- Infrastructure report location picker supports manual map pins and optional browser geolocation after user permission; coordinates are submitted with the report only when selected.
- AI assistant has starter prompts, formatted draft output, loading feedback and a copy-to-clipboard action.
- `python manage.py seed_reference_data` idempotently adds all 47 Kenyan counties, representative ward/sub-county samples for selected counties, and starter infrastructure/campaign categories. Ward and sub-county data is not a complete national directory.
- Visual refresh uses the user's approved AI-generated collage assets as photo-only, optimized crops across the homepage hero, Infrastructure Watch, Community Aid, Explore Communities, category-based public cards, Impact and a responsive panoramic Deep Navy footer. Reusable SVG illustrations and organisation identity marks remain available. No baked-in collage headlines/buttons are shown, public report uploads remain private, and no API changes are required.
- Private in-app notifications for report status, organisation application decisions, campaign decisions and contribution status; users can mark only their own items read.
- Audited report moderation/publication, organisation and campaign reviews, and contribution status changes. Audit history is administrator-only and available in the account dashboard.
- Seventy backend tests, frontend build/lint verification and clean Python diagnostics.
- Phase 9 QA & security hardening: guarded non-mapping payloads across API serializers, enforced user-attribute password validation on password reset confirmation, protected elevated roles during organisation approval, added accessible mobile navigation, and fixed page title and external link attributes.

## Outstanding functionality

- Field-verifier assignment workflow.
- Field-verifier assignment and deployment.

## Known issues and limitations

- PostgreSQL/PostGIS is not yet configured.
- The earlier generated SQLite database predates the custom user model; the current local setup uses `jengajamii.sqlite3`.
- Fictional demonstration accounts and demo fixtures do not exist; the separate reference-data seed command supplies starter locations and categories.
- Password reset email uses the development console backend until production mail is configured.
- `python manage.py check --deploy` is not production-ready yet: email, secret-key and HTTPS/HSTS settings need deployment configuration.
- The included county/ward/category seed data is starter data only; administrators must verify and load maintained, complete reference data before operational use.
- Uploaded report images retain embedded metadata and are not exposed through a public report API.
- Contribution fulfilment and monetary progress are self-reported by organisations and are not independently audited.

## Next recommended action

Phase 10 (Deployment and Demonstration) when ready.
