# JengaJamii Architecture

## System overview

JengaJamii is a modular monolith with separate React and Django applications:

- React/Vite/TypeScript communicates with the platform through REST APIs.
- Django REST Framework owns authentication, validation, permissions and business rules.
- PostgreSQL is the production database.
- SQLite is used only for initial local development when PostgreSQL is not configured.
- Leaflet is used for public report mapping.
- External LLM requests are made only by the backend.

## Initial module boundaries

### Accounts

Users, profiles, roles and authentication. The custom user model authenticates by unique email
and carries citizen, organisation, field-verifier or administrator role labels.

### Infrastructure Watch

Locations, categories, reports, images, status history, assignments and verification.
The initial Django models cover categories, reports, images, status history and
county/sub-county/ward locations. Reference-data records are manageable through Django admin and
must be loaded from a maintained source. Authenticated report submission accepts up to five
JPEG, PNG or WebP images (5 MiB each); embedded metadata is retained, and submission responses
do not expose image URLs. Field verifiers and administrators can change report status through a
controlled, atomic transition endpoint; citizens and organisations cannot moderate reports.
Public report search, filters, details and map markers include only reports marked public; public
responses omit reporter details and image URLs.
The authenticated `/api/v1/infrastructure/my-reports/` endpoint returns only the caller's reports,
including private submissions and their status history; it omits reporter details and image URLs.
Field verifiers and administrators can review reports and apply allowed status transitions.
Publication is restricted to administrators and verified, referred, or resolved reports.

### Community Aid

Organisations, verification, campaign categories, campaigns, images, updates and pledges.

### Contributions

Monetary, goods, services and volunteer records, with fulfilment status.

### Platform

Notifications and audit logs.

## Security model

Backend permissions are authoritative. Frontend role checks only improve navigation and user experience.

Object access must verify ownership or administrative/field-verifier assignment. Public APIs must expose approved reports and campaigns only.

Authentication uses Django server-side sessions and `SessionAuthentication`. Session cookies
are HttpOnly; unsafe requests require a CSRF token supplied through the CSRF endpoint. Login
and registration explicitly enforce CSRF because anonymous DRF requests are not protected by
`SessionAuthentication` alone. Production secure-cookie settings are enabled when `DEBUG` is
false. Use a same-site deployment or reverse proxy for the frontend and API; configure CORS and
trusted CSRF origins when separating their origins.

Current account endpoints are mounted under `/api/v1/auth/`: `csrf/`, `register/`, `login/`,
`me/`, `logout/`, `password-reset/` and `password-reset/confirm/`. Profile updates are limited
to first name, last name and phone number. Password recovery uses Django's expiring token
generator, sends a frontend link through the configured mailer, and returns a generic request
response to avoid disclosing whether an email is registered. Public registration is restricted
to the citizen role. Elevated roles must be assigned administratively; administrator
superusers are created with `createsuperuser`.

## Database relationships

Infrastructure locations form a county → sub-county → ward hierarchy. Sub-county names are unique within a county and ward names within a sub-county. Reports may reference a ward or provide coordinates, have a generated reference and begin in the submitted, non-public state. Report status history stores the previous and new status, actor, note and timestamp rather than relying on free-text workflow state. Allowed transitions are submitted to under review or rejected; under review to verified, referred or rejected; verified to referred or resolved; and referred to resolved. Resolved and rejected are terminal. Public report reads filter to explicitly published records; the moderation workflow and citizen-owned history are not yet implemented.

Organisation verification and campaign approval remain separate workflow models.

## API design

REST resources will use `/api/v1/` conventions. Infrastructure reports support authenticated creation, public listing/detail reads at `/api/v1/infrastructure/reports/`, authenticated owner-only reads at `/api/v1/infrastructure/my-reports/`, and verifier/administrator moderation reads at `/api/v1/infrastructure/moderation/reports/`. Public list reads accept search, category, status and location filters. Status transitions are restricted to field verifiers and administrators; publishing is administrator-only and limited to verified, referred, or resolved reports. Other resource groups will cover auth, organisations, campaigns, contributions, locations, notifications and audit logs.

## Planned file storage

Development uses local media storage. Production must use secure object storage or an equivalent restricted file service. Uploads require type, size and image validation.
