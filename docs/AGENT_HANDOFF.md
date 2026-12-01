# JengaJamii Agent Handoff

## 1. Project and purpose

JengaJamii is an independent community platform for infrastructure reporting and community aid coordination in Kenya.

## 2. Technology stack

- React, TypeScript, Vite, Tailwind CSS
- React Router
- Leaflet
- Django, Django REST Framework
- SQLite for initial local development
- PostgreSQL/PostGIS planned for production
- External LLM API through Django

## 3. Repository structure

- `frontend/` - React application
- `backend/` - Django project
- `docs/` - Architecture and persistent handover documentation

## 4. Current implementation status

Phase 1 is implemented at the foundation level. The framework projects build successfully and the responsive branded homepage is available.

## 5. Completed features

The initial responsive JengaJamii public shell and module navigation are complete and verified. Authentication and operational workflows are not complete.

## 6. Incomplete features

Authentication, database domain models, public APIs, reporting, organisations, campaigns and contributions remain incomplete.

## 7. Current task

Verify the responsive homepage visually, then implement authentication and user/role models.

## 8. Known bugs

No critical bug is confirmed. Authentication pages are intentionally informational until role workflows are implemented.

## 9. Important technical decisions

See `docs/DECISIONS.md` and `docs/ARCHITECTURE.md`.

## 10. Database setup

Create `backend/.env` from `backend/.env.example`. The default development database is SQLite. Set DATABASE_URL and POSTGRES_* values when PostgreSQL is available.

## 11. Frontend setup

```powershell
cd frontend
npm install
npm run dev
```

## 12. Backend setup

```powershell
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

## 13. Environment variables

Use `.env.example` files. Never commit real secrets.

## 14. Tests

- Frontend: `npm run build`
- Frontend lint: `npm run lint`
- Backend: `python manage.py check`

## 15. Exact next task

Verify the responsive homepage visually, then implement authentication and user/role models.
