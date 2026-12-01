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

Users, profiles, roles and authentication.

### Infrastructure Watch

Locations, categories, reports, images, status history, assignments and verification.

### Community Aid

Organisations, verification, campaign categories, campaigns, images, updates and pledges.

### Contributions

Monetary, goods, services and volunteer records, with fulfilment status.

### Platform

Notifications and audit logs.

## Security model

Backend permissions are authoritative. Frontend role checks only improve navigation and user experience.

Object access must verify ownership or administrative/field-verifier assignment. Public APIs must expose approved reports and campaigns only.

## Database relationships

The implementation will use foreign keys and explicit status history rather than storing workflow state in free-text fields. County, sub-county and ward records provide shared location data. Organisation verification and campaign approval remain separate workflow models.

## API design

REST resources will use `/api/v1/` conventions. Initial resource groups will cover auth, reports, organisations, campaigns, contributions, locations, notifications and audit logs.

## Planned file storage

Development uses local media storage. Production must use secure object storage or an equivalent restricted file service. Uploads require type, size and image validation.
