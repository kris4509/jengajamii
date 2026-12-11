# JengaJamii Deployment & Demonstration Guide

## 1. Production Environment Configuration

### Backend (`backend/.env` or platform environment variables)

Copy `backend/.env.example` and configure all production values before starting the application:

| Variable | Required in Production | Example / Notes |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | Yes | Long random string (50+ characters, never `django-insecure-...`). |
| `DJANGO_DEBUG` | Yes | `false` |
| `DJANGO_ALLOWED_HOSTS` | Yes | Comma-separated domain names (e.g., `jengajamii.example.org,api.jengajamii.example.org`). |
| `DATABASE_URL` | Yes | `postgresql://user:password@db-host:5432/jengajamii` (or set `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`). |
| `CORS_ALLOWED_ORIGINS` | Yes | Exact frontend origin(s), e.g., `https://jengajamii.example.org`. |
| `CSRF_TRUSTED_ORIGINS` | Yes | Exact frontend origin(s), e.g., `https://jengajamii.example.org`. |
| `FRONTEND_URL` | Yes | Public frontend URL for password reset links (e.g., `https://jengajamii.example.org`). |
| `DEFAULT_FROM_EMAIL` | Yes | Sender address for password reset emails (e.g., `noreply@jengajamii.example.org`). |
| `EMAIL_HOST` | Yes | SMTP host (triggers `smtp.EmailBackend` in `MAILERS`). |
| `EMAIL_PORT` | Recommended | `587` (with `EMAIL_USE_TLS=true`). |
| `EMAIL_HOST_USER` / `EMAIL_HOST_PASSWORD` | Yes | SMTP credentials. |
| `DJANGO_MEDIA_ROOT` | Recommended | Path to restricted/persistent private media volume (e.g., `/var/data/jengajamii/media`). |
| `DJANGO_SECURE_SSL_REDIRECT` | Recommended | `true` (set `false` only if TLS redirect is handled exclusively at an upstream load balancer). |
| `DJANGO_SECURE_HSTS_SECONDS` | Recommended | `31536000` (1 year). |
| `LLM_API_KEY` / `LLM_API_URL` / `LLM_MODEL` | Optional | Backend-only AI assistant credentials (never exposed to the frontend). |

### Frontend (`frontend/.env` or build-time environment)

- Serve the built `frontend/dist/` bundle and the Django `/api/` backend from the **same site/domain** via a reverse proxy (e.g., Nginx, Caddy, or cloud ingress) so `HttpOnly` session cookies and CSRF cookies work reliably with `SameSite=Lax`.
- Set `VITE_API_URL=/api` (default in `frontend/.env.example`) when proxying `/api` on the same origin.

## 2. Production Database & Secure File Storage

1. **PostgreSQL:** Provision a PostgreSQL database (with PostGIS enabled if future spatial queries are added). `config/settings.py` automatically selects `django.db.backends.postgresql` with `CONN_MAX_AGE=60` when `DATABASE_URL` or `POSTGRES_DB` is set.
2. **Migrations & Static Files:**
   ```bash
   cd backend
   python manage.py migrate
   python manage.py collectstatic --noinput
   python manage.py seed_reference_data
   ```
3. **Secure Media Storage:**
   - Uploaded report images are stored under `MEDIA_ROOT` (`DJANGO_MEDIA_ROOT`).
   - `config/urls.py` intentionally does **not** serve `MEDIA_URL` publicly, and public API serializers never return image URLs.
   - In production, mount `DJANGO_MEDIA_ROOT` on a non-public persistent volume (or private object storage) accessible only to authorized internal/moderation tooling.
4. **Deployment Verification Check:**
   ```bash
   python manage.py check --deploy
   ```
   With `DJANGO_DEBUG=false`, a 50+ character `DJANGO_SECRET_KEY`, and `EMAIL_HOST` configured, `manage.py check --deploy` reports zero issues.

## 3. Deploying on Render (Recommended)

A [render.yaml](file:///c:/Users/ADMIN/Desktop/jengajamii/render.yaml) Blueprint and [backend/build.sh](file:///c:/Users/ADMIN/Desktop/jengajamii/backend/build.sh) are included at the repository root.

1. Push your latest commits to GitHub (`git push origin main`).
2. In the **Render Dashboard**, click **New + → Blueprint** and connect your GitHub repository.
3. Render will detect `render.yaml` and provision:
   - `jengajamii-db` (PostgreSQL)
   - `jengajamii-api` (Django + Gunicorn + WhiteNoise)
   - `jengajamii-web` (React/Vite Static Site with `/api/*` rewrite to the API)
4. In `jengajamii-api` → **Environment**, fill in the prompted values:
   - `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`: set all three to your `jengajamii-web` URL (e.g., `https://jengajamii-web.onrender.com`).
   - `EMAIL_HOST`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL`: your SMTP settings for password reset emails.
   - `LLM_API_KEY`: your Gemini (or Groq) API key.
5. In `jengajamii-web` → **Redirects/Rewrites**, verify the `/api/*` rewrite destination matches your actual `jengajamii-api` URL (`https://<your-api-service>.onrender.com/api/*`).
6. Open `jengajamii-api` → **Shell** to create your first administrator account:
   ```bash
   python manage.py createsuperuser
   ```

## 4. Manual Production Setup (Generic Linux / VPS)

1. Build the frontend:
   ```bash
   cd frontend
   npm ci
   npm run build
   ```
2. Serve the Django backend behind HTTPS using a production WSGI server (e.g., `gunicorn config.wsgi:application --bind 0.0.0.0:8000`) and reverse-proxy `/api/` and `/admin/` to Django while serving `frontend/dist/` for all SPA routes.
3. Create an administrator account:
   ```bash
   python manage.py createsuperuser
   ```

## 4. Fictional Demo Data, Reset & Reseed Instructions

> **Important:** Fictional demo accounts are **never** seeded automatically and `seed_demo_data` refuses to run when `DEBUG=False` unless `--allow-non-debug` is explicitly passed in a dedicated staging/demo environment.

### Seed Demo Data (Local / Demo Only)

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py seed_demo_data
```

### Reset and Reseed Demo Data

To wipe only the fictional `.test` demo accounts and `JJ-DEMO-*` records and recreate them cleanly:

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py seed_demo_data --reset
```

To completely wipe a local SQLite database and start fresh:

```powershell
cd backend
Remove-Item jengajamii.sqlite3 -ErrorAction SilentlyContinue
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_demo_data
```

### Fictional Demo Accounts

All demo accounts use the password `DemoPass!2026` (override with `--password`):

| Role | Email | Capabilities |
| --- | --- | --- |
| Citizen | `citizen.demo@jengajamii.test` | Submit reports, view private report history, apply for organisation, offer/withdraw contributions. |
| Field Verifier | `verifier.demo@jengajamii.test` | Review & transition report statuses (`submitted` → `under_review` → `verified`/`referred`/`rejected`). |
| Organisation | `org.demo@jengajamii.test` | Manage campaigns for *Amani Community Initiative (Demo)*, accept/decline/fulfil contribution offers, draft campaigns with AI. |
| Administrator | `admin.demo@jengajamii.test` | All moderation + publish/unpublish reports, approve/reject organisations & campaigns, view audit events. |

## 5. End-to-End Demonstration Walkthrough

1. **Public Discovery (`/` → `/infrastructure` → `/aid` → `/impact`):**
   - Browse the homepage (`EN | SW` language toggle in header), inspect the 3 published `JJ-DEMO-*` markers on the Leaflet map at `/infrastructure`, view the 2 approved campaigns at `/aid`, and check the report lifecycle bar on `/impact`.
2. **Citizen Reporting (`/infrastructure/report`):**
   - Sign in as `citizen.demo@jengajamii.test`, drop a pin on the interactive map (or select a County/Sub-county/Ward), attach an image, and submit. Verify the new report appears in `/dashboard` under **My Reports** as private (`submitted`).
3. **Field Verification & Publication (`/dashboard` → Report Moderation):**
   - Sign in as `verifier.demo@jengajamii.test` to transition the report to `under_review` → `verified`.
   - Sign in as `admin.demo@jengajamii.test` to publish the verified report, then confirm it now appears publicly on `/infrastructure`.
4. **Community Aid & Contributions (`/aid/campaigns/<id>` → `/dashboard`):**
   - As `citizen.demo@jengajamii.test`, submit a monetary or volunteer offer on a campaign.
   - As `org.demo@jengajamii.test`, accept and fulfil the offer in **Campaigns & Offers**, and verify `/aid` and `/impact` update the fulfilled totals.
5. **AI Assistant (`/assistant`):**
   - Ask for platform guidance or draft a report in English or Kiswahili, then use **Copy text** to copy the formatted draft.
