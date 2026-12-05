# Technical Decisions

## 2026-12-01

### React and Django

- **Decision:** Use React/TypeScript/Vite for the frontend and Django REST Framework for the backend.
- **Reason:** The proposed stack provides separate concerns, a mature ecosystem and straightforward deployment.
- **Consequences:** Frontend and backend have separate environment, dependencies and build processes.

### PostgreSQL in production

- **Decision:** Use PostgreSQL in production and SQLite only for convenient local startup.
- **Reason:** PostgreSQL supports reliable relational workflows and a later PostGIS migration.
- **Consequences:** DATABASE_URL and POSTGRES_* values are required for production deployment.

### Backend AI integration

- **Decision:** Keep all LLM credentials and provider calls in Django.
- **Reason:** Prevents secret exposure and allows permission-aware record access.
- **Consequences:** The frontend receives only controlled assistant responses.

### MVP scope

- **Decision:** Exclude real financial custody and direct government integrations from the MVP.
- **Reason:** The brief identifies these as advanced or risky features that should not delay core workflows.

### Public privacy

- **Decision:** Public reports and campaigns must use approved, anonymised content.
- **Reason:** Protect children, patients and vulnerable beneficiaries.

### Session-based authentication

- **Decision:** Use Django server-side sessions with CSRF protection rather than browser-stored bearer tokens.
- **Reason:** Session cookies can remain HttpOnly and Django already provides password hashing, session rotation and CSRF primitives.
- **Consequences:** Frontend requests include credentials and unsafe requests obtain a CSRF token. Production frontend/API hosting must preserve same-site cookies and configure CORS/CSRF origins as needed.

### Citizen-only public registration

- **Decision:** Public signup creates citizen accounts only; role input is rejected.
- **Reason:** Organisation accounts require a separate profile and verification workflow, while administrative and field-verifier roles must not be self-assigned.
- **Consequences:** Organisation onboarding and field-verifier assignment remain in later phases.

### Password recovery

- **Decision:** Use Django's expiring, single-use password reset tokens and the configured email backend. Return a generic response for all valid reset requests.
- **Reason:** Avoid disclosing whether an email address has an account and rely on Django's maintained token/password mechanisms.
- **Consequences:** The frontend URL and email backend must be configured for deployment; development uses the console backend.

### Infrastructure report image uploads

- **Decision:** Accept up to five JPEG, PNG or WebP images per report, at 5 MiB per image, and preserve embedded image metadata.
- **Reason:** Use the upload policy confirmed by the project owner.
- **Consequences:** GPS/EXIF metadata can contain sensitive details. The submission API does not return image URLs, and any future public-image workflow must explicitly account for this metadata policy.

### Infrastructure report status workflow

- **Decision:** Only field verifiers and administrators may change report status. Allowed transitions are submitted to under review or rejected; under review to verified, referred or rejected; verified to referred or resolved; and referred to resolved. Resolved and rejected reports are terminal. Transition notes are optional.
- **Reason:** Preserve a controlled review lifecycle and record who made each status change without allowing citizens or organisations to moderate reports.
- **Consequences:** Status changes are available through a CSRF-protected API; the status and history entry are written atomically.

### Public Infrastructure Watch listings

- **Decision:** Public listing, search, filters, details and map markers include only reports explicitly marked public. Public responses omit reporter details and image URLs; coordinates are used only for published map markers.
- **Reason:** Keep unreviewed submissions private and limit public exposure to content approved for publication.
- **Consequences:** Public listings may be empty until a moderation workflow publishes reports. Citizen-owned report history remains available only through a separate authenticated dashboard.

### Citizen-owned Infrastructure Watch dashboard

- **Decision:** An authenticated user's report dashboard includes only reports they submitted, including private reports, with their status history. It omits reporter identity and image URLs.
- **Reason:** Let reporters follow their submissions without exposing unreviewed reports to other users or the public.
- **Consequences:** The API filters by the authenticated user on the server; public report responses remain limited to explicitly published records.

### Infrastructure report moderation and publication

- **Decision:** Field verifiers and administrators may apply the approved status transitions. Only administrators may publish or unpublish reports, and publication is allowed only for verified, referred, or resolved reports.
- **Reason:** Keep review authority distinct from public release and ensure reports pass verification before appearing in public listings.
- **Consequences:** The server enforces role and status eligibility; unverified and rejected reports remain private.

### Organisation onboarding and verification

- **Decision:** A representative applies from an existing citizen account. Only administrators can approve or reject applications; approval changes the account to the organisation role. Rejections include an explanation, and applicants can edit and resubmit rejected applications.
- **Reason:** Keep account creation open to citizens while preventing self-assigned organisation privileges and giving applicants actionable review feedback.
- **Consequences:** A user can have one organisation application. Verified profiles cannot be changed by their owners and are the only profiles shown publicly. Public profiles omit registration numbers, contact email, phone number and review information.

### Community campaign creation and approval

- **Decision:** Only administrators may approve or reject campaigns. Campaigns edited after approval return to draft and are hidden publicly until they are resubmitted and approved again.
- **Reason:** Keep public campaigns reviewed and ensure any changed claims are rechecked before they remain visible.
- **Consequences:** Only verified organisation accounts can manage campaigns. Rejected campaigns require an administrator's reason and may be edited and resubmitted. Public campaign responses omit applicant contact details and internal review data.

### Campaign needs and monetary targets

- **Decision:** Campaigns may describe an informational monetary target in KES, non-cash needs, or both. JengaJamii does not collect, process or hold campaign funds.
- **Reason:** Let organisations communicate the assistance needed without introducing financial custody into the MVP.
- **Consequences:** A campaign must provide at least one type of need. Monetary targets are informational only; payment processing remains out of scope. Off-platform offers follow the separate contribution workflow below.

### Community contributions and fulfilment

- **Decision:** Only signed-in citizen accounts may offer monetary, goods, services or volunteer contributions to currently approved campaigns from verified organisations. Monetary offers record intent only; donors coordinate and transfer funds directly with the organisation. JengaJamii does not process, hold or independently verify funds.
- **Reason:** Allow organisations to coordinate support while keeping payment custody and transaction processing out of the platform.
- **Consequences:** Contributions begin pending. The owning organisation may accept or decline a pending contribution, and may mark an accepted contribution fulfilled or declined. Contributors may withdraw while a contribution is pending, but not after acceptance. The campaign-owning organisation can see contributor contact details for coordination; contributors can see the organisation's contact email privately after acceptance. Public campaign progress shows only organisation-marked fulfilled monetary totals and counts, never contributor identities, descriptions or pending pledges. Progress is an organisation-reported record, not an independent audit.

## 2026-12-05

### In-app notifications and audit history

- **Decision:** Use in-app notifications only for report status changes, organisation application decisions, campaign decisions, and contribution status updates. Keep notifications private to the affected account. Record moderation, review, publication and contribution status changes in an audit history visible only to administrators.
- **Reason:** Provide actionable workflow updates without requiring email delivery configuration, while keeping a central record of privileged actions.
- **Consequences:** Users may list and mark read only their own notifications. The audit API and dashboard show the latest 100 events and store actor, target, action, summary and status/publication changes without copying report or contribution descriptions. Email notifications are not enabled.

### AI assistant integration

- **Decision:** Keep provider credentials and LLM calls in Django. The assistant accepts guidance, report-draft and organisation campaign-draft tasks, and supports English or Kiswahili responses.
- **Reason:** Prevent browser exposure of credentials and keep platform permissions, safety boundaries and provider failure handling authoritative on the backend.
- **Consequences:** The assistant endpoint requires a signed-in session. Campaign-draft requests are limited to organisation accounts. Requests accept only task, language and message fields and never retrieve or return private database records. The assistant cannot submit reports/campaigns or process payments; drafts require normal platform workflows. Provider configuration failures return explicit service-unavailable responses, while provider/request failures return explicit bad-gateway responses.
