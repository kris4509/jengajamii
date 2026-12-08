# JengaJamii Architecture

## System overview

JengaJamii is a modular monolith with separate React and Django applications:

- React/Vite/TypeScript communicates with the platform through REST APIs.
- Django REST Framework owns authentication, validation, permissions and business rules.
- PostgreSQL is the production database.
- SQLite is used only for initial local development when PostgreSQL is not configured.
- Leaflet is used for public report mapping.
- External LLM requests are made only by the backend.
- The frontend combines reusable SVG illustrations with optimized, AI-generated photo crops for
  the homepage hero, Infrastructure Watch, Community Aid, community directory, campaign/report
  category cards, Impact and the footer panorama. The crops are stored under
  `frontend/src/assets/community/`; branded hero imagery remains under `frontend/src/assets/brand/`.
  Responsive navigation, English/Kiswahili language context and accessible transient toast
  feedback are also frontend concerns. Public report photos remain excluded from public responses;
  campaign and organisation APIs do not currently provide image fields.

## Initial module boundaries

### Accounts

Users, profiles, roles and authentication. The custom user model authenticates by unique email
and carries citizen, organisation, field-verifier or administrator role labels.

### Infrastructure Watch

Locations, categories, reports, images, status history, assignments and verification.
The initial Django models cover categories, reports, images, status history and
county/sub-county/ward locations. The idempotent `seed_reference_data` management command creates
the 47 county records, representative sub-county/ward records for selected counties, and initial
infrastructure and campaign categories. It is a starter dataset, not a complete nationwide
sub-county and ward directory; maintain and verify location reference data before operational use.
Authenticated report submission accepts up to five
JPEG, PNG or WebP images (5 MiB each); embedded metadata is retained, and submission responses
do not expose image URLs. Field verifiers and administrators can change report status through a
controlled, atomic transition endpoint; citizens and organisations cannot moderate reports.
Public report search, filters, details and map markers include only reports marked public; public
responses omit reporter details and image URLs.
The authenticated `/api/v1/infrastructure/my-reports/` endpoint returns only the caller's reports,
including private submissions and their status history; it omits reporter details and image URLs.
Field verifiers and administrators can review reports and apply allowed status transitions.
Publication is restricted to administrators and verified, referred, or resolved reports.
The report form supports a ward/landmark location and optional map coordinates. Users can select
a map point manually or request the browser's current location after granting permission; the
coordinates are included only when the report is submitted. The app does not collect location in
the background.

### Community Aid

Organisation applications are reviewed by administrators; only verified profiles are public, and
their public responses omit private contact and registration data. Verified organisation accounts
can create and manage campaign drafts, then submit them for administrator review. Rejected
campaigns require a review reason and can be edited and resubmitted. Editing an approved campaign
returns it to draft and removes it from public results until it is approved again. Public campaign
list/detail reads include only approved campaigns from verified organisations and omit applicant
contact information and review data. Campaigns can describe an informational KES target and/or
non-cash needs; JengaJamii does not process or hold campaign funds.

### Contributions

Signed-in citizens can offer monetary pledges, goods, services or volunteer time to approved
campaigns owned by verified organisations. Monetary offers record intent only; transfers are
arranged directly between contributor and organisation. Offers begin pending, can be withdrawn by
the contributor while pending, and are managed by the owning organisation through accepted,
declined and fulfilled states. Contributor history is private; the organisation sees contributor
contact details for coordination, while an accepted contributor can see the organisation contact
email. Public campaign responses expose only aggregate fulfilled monetary amounts and fulfilled
offer counts, without donor identities or offer descriptions. These totals are organisation-
reported and are not independently verified by the platform.

### Platform

In-app notifications are private to each recipient and cover report status changes, organisation
application decisions, campaign decisions, and contribution status updates. Users can mark only
their own notifications read. Email delivery is not part of this phase.

Audit events capture moderation/status/publication actions across reports, organisation
applications, campaigns and contributions. Events retain the acting account email and minimal
before/after status metadata, not report or contribution descriptions. Only administrators can
read the most recent 100 events through the API and account dashboard.

### AI Assistant

The assistant is an authenticated, backend-only provider integration for platform guidance,
Infrastructure Watch report drafting and organisation campaign drafting. It supports English
and Kiswahili, rejects unknown request fields, and prevents campaign drafting by non-organisation
accounts. Provider credentials and request payloads are not exposed to the frontend. The assistant
does not read private account/report/campaign/contribution records, submit data on the user's behalf,
process payments or verify emergencies. It returns provider-unavailable and provider-failure states
explicitly rather than presenting a fabricated successful draft.
The assistant page also provides task-specific starter prompts, a formatted response workspace,
loading feedback and a copy-to-clipboard action. The AI response language can be selected
independently of the site's language setting.

### Frontend language and feedback

The site language selector currently translates the primary navigation and homepage content into
English or Kiswahili and persists the selection in browser local storage. This is a partial UI
translation: forms, dashboards, help content and most other page copy remain English. The reusable
toast provider displays dismissible success, error or informational feedback for selected actions;
it is separate from the persistent in-app notification inbox described below.

## Security model

Backend permissions are authoritative. Frontend role checks only improve navigation and user experience.

Object access must verify ownership or administrative/field-verifier assignment. Public APIs must expose explicitly published reports and approved campaigns only.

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

Infrastructure locations form a county → sub-county → ward hierarchy. Sub-county names are unique within a county and ward names within a sub-county. Reports may reference a ward or provide coordinates, have a generated reference and begin in the submitted, non-public state. Report status history stores the previous and new status, actor, note and timestamp rather than relying on free-text workflow state. Allowed transitions are submitted to under review or rejected; under review to verified, referred or rejected; verified to referred or resolved; and referred to resolved. Resolved and rejected are terminal. Public report reads filter to explicitly published records; separate moderation and citizen-owned history APIs enforce their respective permission filters.

Organisation verification and campaign review are separate workflows. Campaigns belong to a
verified organisation profile and may optionally reference a county. Their status, submission
time, review note, reviewer and review time are recorded on the campaign.

Contributions belong to a campaign and begin with a citizen contributor. The campaign relation
protects campaign history from deletion; contributor deletion preserves the contribution record
with a null contributor. Acceptance and fulfilment timestamps accompany the corresponding
organisation-managed status transitions.

## API design

REST resources use `/api/v1/` conventions. Infrastructure reports support authenticated creation, public listing/detail reads at `/api/v1/infrastructure/reports/`, authenticated owner-only reads at `/api/v1/infrastructure/my-reports/`, and verifier/administrator moderation reads at `/api/v1/infrastructure/moderation/reports/`. Public list reads accept search, category, status and location filters. Status transitions are restricted to field verifiers and administrators; publishing is administrator-only and limited to verified, referred, or resolved reports. Campaign resources include public approved-only list/detail reads at `/api/v1/campaigns/`, verified-organisation management at `/api/v1/campaigns/mine/`, and administrator review at `/api/v1/campaigns/review/`. Categories are publicly readable and administrator-managed through Django admin.

Run `python manage.py seed_reference_data` from the backend directory to add missing starter
county, representative ward/sub-county, infrastructure category and campaign category records.
The command uses `get_or_create`, so rerunning it does not overwrite existing reference entries.

Contribution routes include citizen offer creation at
`/api/v1/contributions/campaigns/<campaign_id>/`, private contributor history at
`/api/v1/contributions/mine/`, pending-offer withdrawal at
`/api/v1/contributions/mine/<contribution_id>/withdraw/`, and verified-organisation offer
management at `/api/v1/contributions/organisation/` with status updates at
`/api/v1/contributions/organisation/<contribution_id>/status/`. Campaign public list/detail
responses include fulfilled monetary totals and fulfilled offer counts only.

Activity resources expose the signed-in user's notification inbox at
`/api/v1/activity/notifications/`, allow marking an owned item read at
`/api/v1/activity/notifications/<notification_id>/read/`, and restrict
`/api/v1/activity/audit-events/` to administrator accounts.

## Planned file storage

Development uses local media storage. Production must use secure object storage or an equivalent restricted file service. Uploads require type, size and image validation.
