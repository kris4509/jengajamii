# JengaJamii enhancement tracker

Legend: `[x]` complete and tested, `[ ]` pending, `[!]` blocked or needs attention.
Baseline before this work: 72 backend tests passing.

## Stage 1: Roles, authentication and dashboard routing

### Phase 1: Final account and role structure: [x]
- Inspected: `accounts.User.Role`, every permission class, tests and demo seed that used `field_verifier`.
- Changed: removed the Field Verifier role. Administrators now handle all report verification, status changes
  and publication. A data migration converts any existing field verifiers to citizens (reversible).
- Tested: migration run against a real database; role-boundary tests for anonymous, citizen, organisation
  and administrator against every admin-only endpoint.

### Phase 2: Authentication and dashboard access: [!]
- [x] 2.1 Public registration creates citizens only (extra `role` field rejected: tested).
- [x] 2.2 `/dashboard` redirects by role to `/citizen/dashboard`, `/organisation/dashboard`, `/admin/dashboard`.
  Guests go to `/login`; users who open another role's dashboard are redirected to their own.
  Tested with 15 redirect cases; the API enforces roles independently.
- [x] 2.3 `create_admin` command with env-var / prompt / generated password, forced change on first login,
  recovery (`--reset-password`), no public admin registration. Tested, including a live HTTP run. See
  `docs/ADMIN_SETUP.md`.
- [x] 2.4 Password minimum raised to 10, login/change-password throttling, server-enforced password change,
  session kept after change.
- [!] 2.4 Two-factor authentication for administrators is **not implemented**. The spec marks it "where practical".
- [!] The three dashboards currently share one component (`AccountDashboard`) and are only separated by route.
  Truly distinct dashboards are Phases 4 and 6.

### Phases 3 to 12: [ ] pending
