# JengaJamii Project Status

## Project overview

JengaJamii is an independent community platform for reporting infrastructure concerns and coordinating verified community assistance.

## Current development status

- **Current phase:** Phase 3 - Authentication and User Management
- **Last completed task:** Citizen registration, session authentication and account view
- **Current task:** Complete remaining account workflows, then Infrastructure Watch
- **Overall completion estimate:** 16%

## Completed functionality

- Git initialized and connected to the project GitHub remote.
- React/TypeScript/Vite and Django REST foundations.
- Responsive branded homepage and module navigation.
- Custom email-based user model with citizen, organisation, field-verifier and administrator roles.
- Citizen registration, login, logout and authenticated current-user API.
- CSRF-protected login/registration and secure Django password hashing.
- Protected account page with session persistence.
- Authentication API tests, migrations, frontend build/lint verification and clean Python diagnostics.

## In-progress functionality

- Phase 3 account and role workflows are partially complete.
- Public content pages and data-driven APIs remain in progress.

## Outstanding functionality

- Password recovery and profile editing.
- Organisation onboarding and verification; field-verifier assignment.
- Public report/campaign listings, Explore Communities, Impact and Help pages.
- Infrastructure reporting, moderation and verification.
- Campaigns, contributions, transparency, AI, notifications and deployment.

## Known issues and limitations

- PostgreSQL/PostGIS is not yet configured.
- The earlier generated SQLite database predates the custom user model; the current local setup uses `jengajamii.sqlite3`.
- Demonstration accounts and seed data do not exist.
- Organisation and field-verifier role records have no onboarding or authorization workflows yet.
- The report submission route remains informational until Infrastructure Watch is implemented.
- `python manage.py check --deploy` is not production-ready yet: the console email backend and HTTPS/HSTS/secret-key deployment configuration need to be set.

## Next recommended action

Implement the password-recovery flow with Django's reset tokens and development console email backend, then add focused tests.
