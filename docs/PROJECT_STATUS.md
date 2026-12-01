# JengaJamii Project Status

## Project overview

JengaJamii is an independent community platform for reporting infrastructure concerns and coordinating verified community assistance.

## Current development status

- **Current phase:** Phase 6 - Contributions and Transparency
- **Last completed task:** Explore Communities, Impact and Help pages
- **Next task:** Implement contribution records without custody of funds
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
- Verified organisations can create, edit, submit and resubmit campaigns; administrators can approve or reject pending campaigns, and edits to approved campaigns hide them until reapproval.
- Public campaign list and detail pages show only approved campaigns from verified organisations and omit applicant contact and review information.
- Campaigns describe informational KES targets and/or non-cash needs; the platform does not process or hold funds.
- Explore Communities lists searchable, administrator-verified organisations.
- Impact displays live counts and recent activity for published reports and approved campaigns, without presenting activity as completed outcomes or funds raised.
- Help provides reporting and campaign guidance, FAQs and the emergency-service disclaimer.
- Fifty-three backend tests, frontend build/lint verification and clean Python diagnostics.

## Outstanding functionality

- Field-verifier assignment workflow.
- Contributions, transparency, AI, notifications and deployment.

## Known issues and limitations

- PostgreSQL/PostGIS is not yet configured.
- The earlier generated SQLite database predates the custom user model; the current local setup uses `jengajamii.sqlite3`.
- Demonstration accounts and seed data do not exist.
- Password reset email uses the development console backend until production mail is configured.
- `python manage.py check --deploy` is not production-ready yet: email, secret-key and HTTPS/HSTS settings need deployment configuration.
- County, sub-county, ward and category rows are not seeded; administrators must load maintained reference data.
- Uploaded report images retain embedded metadata and are not exposed through a public report API.

## Next recommended action

Implement the Phase 6 contribution records and fulfilment workflows without processing or holding funds.
