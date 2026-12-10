# JengaJamii Agent Handoff

## 1. Project and purpose

JengaJamii is an independent community platform for infrastructure reporting and community aid coordination in Kenya.

## 2. Technology stack

- React, TypeScript, Vite, Tailwind CSS, React Router and Leaflet
- Django, Django REST Framework and Django server-side sessions
- SQLite (`backend/jengajamii.sqlite3`) locally; PostgreSQL/PostGIS planned for production
- External LLM API through Django only

## 3. Repository structure

- `frontend/` - React application and shared auth client/context
- `backend/config/` - Django settings and URL routing
- `backend/accounts/` - Custom user model, auth serializers/views and tests
- `backend/infrastructure/` - Infrastructure categories, locations, reports and status history
- `backend/organisations/` - Organisation applications, administrator review and verified public profiles
- `backend/campaigns/` - Campaign categories, verified-organisation management and administrator review
- `backend/contributions/` - Citizen offers, private history and organisation fulfilment tracking
- `backend/assistant/` - Authenticated provider-neutral AI guidance and drafting API
- `docs/` - Architecture, decisions, status, plan, handoff and role-based user guide

## 4. Current implementation status

Phases 2 through 9 are complete, including Infrastructure Watch, organisation verification,
campaigns, public community pages, contributions and transparency, the AI assistant,
administration and notifications, and cross-workflow QA and security hardening. Phase 10,
deployment and demonstration, is next (not started yet).

## 5. Completed features

Responsive branded homepage and module navigation. Approved AI-generated collage panels are cropped to remove baked-in promotional text and used as optimized photos for the hero, Infrastructure Watch, Community Aid, Explore Communities, public report/campaign categories, Impact and the footer panorama. Original SVG illustrations and organisation identity marks remain reusable; public report photo URLs remain private. The interface also includes a persistent EN/SW language selector (translated navigation and selected homepage content only), and accessible dismissible toast feedback. Citizen registration, email login, server-side sessions, logout, CSRF protection, authenticated current-user account page, profile editing and single-use password reset links are implemented and covered by tests.
Infrastructure categories, county/sub-county/ward locations, reports, generated references and status-history storage are modeled and migrated.
Run `python manage.py seed_reference_data` from `backend/` to idempotently add all 47 counties, representative sub-county/ward records for selected counties, and initial infrastructure/campaign categories. This is starter reference data, not a complete nationwide ward/sub-county directory.
Authenticated report creation validates input, records the initial status event and accepts up to five JPEG/PNG/WebP images at 5 MiB each. The report form supports manual map pinning or browser geolocation after explicit permission; location is not collected in the background.
Only field verifiers and administrators can transition report status; each allowed change atomically updates the report and records its actor and optional note.
Public report search, filtering, details and map markers only include explicitly published reports; public responses do not include reporter details or image URLs.
Authenticated citizens can view only their own reports, including private submissions and status history; the dashboard response omits reporter details and image URLs.
Field verifiers and administrators can apply the defined status transitions. Only administrators can publish verified, referred or resolved reports.
Citizens can submit one organisation application and edit pending applications. Rejected applications require administrator feedback and can be edited and resubmitted. Approval promotes the applicant to the organisation role. Only verified profiles appear on the Community Aid page; public serializers omit private contact, registration and review data.
Verified organisations can create and edit campaign drafts, submit them for review, and edit rejected campaigns for resubmission. Administrators alone approve or reject pending campaigns; rejection requires a reason. Editing an approved campaign hides it until it is resubmitted and approved again. Public campaign list/detail pages include only approved campaigns from verified organisations and do not expose applicant contact or internal review data. Monetary targets are informational KES amounts, and campaigns may also list non-cash needs; the platform does not handle funds.
Signed-in citizens can offer monetary pledges, goods, services or volunteer time to approved campaigns. Offers remain private and can be withdrawn while pending. Verified campaign owners can accept or decline pending offers, and mark accepted offers fulfilled or declined. Contributors see the organisation's contact email privately after acceptance; organisations see contributor contact details for coordination. Public campaign progress contains only fulfilled monetary amounts and fulfilled offer counts, and is organisation-reported rather than independently audited.
The signed-in AI assistant provides platform guidance and report/campaign drafting in English or Kiswahili. Its workspace includes starter prompts, formatted output, loading feedback and copy-to-clipboard. Provider credentials remain in Django environment settings. Campaign drafting is organisation-only; report drafting and guidance are available to authenticated users. The assistant never creates records or reads private records and returns explicit provider configuration/failure errors.
The account dashboard provides private in-app notifications for report status changes, organisation application decisions, campaign decisions and contribution status updates. Each user can list and mark read only their own notifications. The administrator dashboard also displays the latest 100 audit events; only administrator accounts can read them. Audited events include report status/publication changes, organisation/campaign reviews and contribution status changes. Email notifications are intentionally not enabled.

## 6. Incomplete features

Field-verifier assignment and deployment work remain incomplete.

## 7. Next task

Deploy frontend and backend to the target production hosting provider using `docs/DEPLOYMENT.md`.

## 8. Known bugs

No critical application bug is confirmed. Password-reset emails use the development console backend. Production deployment checks need real mail, secret-key and HTTPS/HSTS configuration.

## 9. Important technical decisions

See `docs/DECISIONS.md` and `docs/ARCHITECTURE.md`. Authentication uses Django session cookies and CSRF, not local-storage tokens. Public signup creates citizen accounts only. Password recovery uses Django's expiry-checked reset tokens and a generic request response.

## 10. Database setup

Copy `backend/.env.example` to `backend/.env`. The default SQLite database is `backend/jengajamii.sqlite3`. Set DATABASE_URL and POSTGRES_* values when PostgreSQL is available. Run `python manage.py migrate` after pulling migrations.

## 11. Frontend setup

```powershell
cd frontend
npm install
npm run dev
```

The development server proxies `/api` to Django at `http://localhost:8000`.

## 12. Backend setup

```powershell
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_reference_data
python manage.py runserver
```

Create an admin account with `python manage.py createsuperuser`.

## 13. Environment variables

Use the `.env.example` files. For Groq, copy `backend/.env.example` to `backend/.env` and set `LLM_API_KEY` there; the example configures Groq's OpenAI-compatible chat-completions URL and the `llama-3.1-8b-instant` model (or for Gemini, use `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` with `LLM_MODEL=gemini-3.5-flash-lite`). Never commit actual secrets or put them in frontend environment variables. Set `FRONTEND_URL` and `DEFAULT_FROM_EMAIL` for password-reset links. Production requires a real mail backend, same-site frontend/API deployment, and correctly configured CORS/CSRF, HTTPS, secret-key and HSTS settings.

## 14. Tests

- Frontend: `npm run build`, `npm run lint`
- Backend: `python manage.py check`, `python manage.py test`

## 15. Exact next task

Phase 10: deployment and demonstration (on hold).
