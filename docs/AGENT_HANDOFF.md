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

Phase 3 citizen account workflows are complete for registration, session authentication, password recovery and profile editing. Phase 4 Infrastructure Watch is now the next development phase. Some Phase 2 public data pages remain incomplete.

## 5. Completed features

Responsive branded homepage and module navigation. Citizen registration, email login, server-side sessions, logout, CSRF protection, authenticated current-user account page, profile editing and single-use password reset links are implemented and covered by tests.

## 6. Incomplete features

Infrastructure report/location models and reporting workflow, public listing pages, organisation verification/onboarding, campaigns and contributions remain incomplete.

## 7. Current task

Create Infrastructure Watch models for categories, Kenyan administrative locations and infrastructure reports.

## 8. Known bugs

No critical application bug is confirmed. The report submission route remains informational. Password-reset emails use the development console backend. Production deployment checks need real mail, secret-key and HTTPS/HSTS configuration.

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
python manage.py runserver
```

Create an admin account with `python manage.py createsuperuser`.

## 13. Environment variables

Use the `.env.example` files. Set `FRONTEND_URL` and `DEFAULT_FROM_EMAIL` for password-reset links. Never commit actual secrets. Production requires a real mail backend, same-site frontend/API deployment, and correctly configured CORS/CSRF, HTTPS, secret-key and HSTS settings.

## 14. Tests

- Frontend: `npm run build`, `npm run lint`
- Backend: `python manage.py check`, `python manage.py test accounts`

## 15. Exact next task

Create and test Infrastructure Watch models for report categories, Kenyan administrative locations and infrastructure reports.
