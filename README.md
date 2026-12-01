# JengaJamii

JengaJamii is an independent community platform for reporting infrastructure concerns and coordinating community assistance across Kenya.

## Technology stack

- React, TypeScript, Vite and Tailwind CSS
- Django and Django REST Framework
- Django server-side sessions and CSRF-protected authentication
- PostgreSQL/PostGIS for production
- Leaflet for maps

## Prerequisites

- Node.js and npm
- Python 3.13 or a compatible supported Django runtime
- PostgreSQL for production

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

## Backend

```powershell
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Copy `backend/.env.example` to `backend/.env` before starting a configured backend. Copy
`frontend/.env.example` to `frontend/.env` only when overriding the frontend API URL.

The development Vite server proxies `/api` requests to Django at `http://localhost:8000`.
Set `VITE_API_URL` only when the API is hosted at another URL. For cross-origin deployments,
configure matching `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` values and serve the
frontend and API from the same site so session cookies remain available.

## Authentication

Citizen accounts can register with an email address, name and password. Sign-in uses Django
sessions; passwords are hashed by Django and registration/login/logout requests are CSRF
protected. The browser never stores session credentials in local storage.

The API currently provides:

- `GET /api/v1/auth/csrf/`
- `POST /api/v1/auth/register/`
- `POST /api/v1/auth/login/`
- `GET /api/v1/auth/me/`
- `POST /api/v1/auth/logout/`

Create administrative accounts with `python manage.py createsuperuser`. Public registration
always creates a citizen; organisation verification and field-verifier assignment are not
implemented yet.

The scaffold is still in development configuration. Set a production secret key, HTTPS
redirect/HSTS policy and a real email backend before deployment; `manage.py check --deploy`
currently reports these incomplete production settings.

## Tests

```powershell
cd frontend
npm run build
npm run lint
```

```powershell
cd backend
python manage.py check
python manage.py test
```
