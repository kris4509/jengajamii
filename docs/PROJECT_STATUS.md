# JengaJamii Project Status

## Project overview

JengaJamii is an independent community platform for reporting infrastructure concerns and coordinating verified community assistance.

## Current development status

- **Current phase:** Phase 5 - Organisations and Community Aid
- **Last completed task:** Organisation profiles and administrator verification
- **Current task:** Campaign creation and approval
- **Overall completion estimate:** 20%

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
- Forty-six backend tests, frontend build/lint verification and clean Python diagnostics.

## In-progress functionality

- Organisation and Infrastructure Watch workflows are implemented; Community Aid campaigns remain in progress.

## Outstanding functionality

- Campaign creation and approval; field-verifier assignment workflow.
- Public campaign listings, Explore Communities, Impact and Help pages.
- Campaigns, contributions, transparency, AI, notifications and deployment.

## Known issues and limitations

- PostgreSQL/PostGIS is not yet configured.
- The earlier generated SQLite database predates the custom user model; the current local setup uses `jengajamii.sqlite3`.
- Demonstration accounts and seed data do not exist.
- Password reset email uses the development console backend until production mail is configured.
- `python manage.py check --deploy` is not production-ready yet: email, secret-key and HTTPS/HSTS settings need deployment configuration.
- County, sub-county, ward and category rows are not seeded; administrators must load maintained reference data.
- Uploaded report images retain embedded metadata and are not exposed through a public report API.

## Next recommended action

Implement organisation campaign creation and approval.
