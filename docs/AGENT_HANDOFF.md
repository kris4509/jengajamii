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
- `docs/` - Architecture, decisions, status, plan and handoff

## 4. Current implementation status

Phase 3 citizen authentication foundation is implemented. Phase 2 public listings and several Phase 3 account workflows remain incomplete.

## 5. Completed features

Responsive branded homepage and module navigation. Citizen registration, email login, server-side sessions, logout, CSRF token endpoint and authenticated current-user account page are implemented and covered by tests.

## 6. Incomplete features

Password recovery, profile edits, organisation onboarding, role administration, reports, campaigns and contributions remain incomplete.

## 7. Current task

Continue account workflows or proceed to Infrastructure Watch after reviewing `docs/IMPLEMENTATION_PLAN.md`.

## 8. Known bugs

No critical application bug is confirmed. The report submission route remains informational; organisation and field-verifier roles have no onboarding workflow yet. Production deployment checks still need real mail, secret-key and HTTPS/HSTS configuration.

## 9. Important technical decisions

See `docs/DECISIONS.md` and `docs/ARCHITECTURE.md`. Authentication uses Django session cookies and CSRF, not local-storage tokens. Public signup creates citizen accounts only.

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
python manage.py runserver
```

Create an admin account with `python manage.py createsuperuser`.

## 13. Environment variables

Use the `.env.example` files. Never commit actual secrets. Frontend requests use cookies; production requires same-site deployment plus correctly configured CORS and CSRF trusted origins.

## 14. Tests

- Frontend: `npm run build`, `npm run lint`
- Backend: `python manage.py check`, `python manage.py test accounts`

## 15. Exact next task

Implement password recovery with Django reset tokens and the development console email backend, then add focused tests. Organisation registration belongs with organisation verification, not as unverified standalone signup.
