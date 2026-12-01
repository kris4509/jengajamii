# JengaJamii

JengaJamii is an independent community platform for reporting infrastructure concerns and coordinating community assistance across Kenya.

## Technology stack

- React, TypeScript, Vite and Tailwind CSS
- Django and Django REST Framework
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

Copy `.env.example` to `.env` before starting a configured environment.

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
