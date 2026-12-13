# Administrator account setup and recovery

JengaJamii has **no public administrator registration**. Administrators are created only by someone with
shell access to the backend, using the `create_admin` management command. Passwords are never stored in
source code, never accepted as command-line arguments (they would end up in shell history), and are hashed
by Django's password system.

Administrators sign in at the normal login page (`/login`) and land on `/admin/dashboard`.

## 1. Create the first administrator

Run from the `backend` folder, after `python manage.py migrate`.

**Option A: generated temporary password (simplest and safest)**

```powershell
python manage.py create_admin --email you@example.org --first-name Your --last-name Name
```

The command prints a temporary password **once**. It is not stored anywhere in readable form. At first login
you are forced to choose a new password before anything else works (enforced on the server, not just in the UI).

**Option B: password from an environment variable**

```powershell
$env:JENGAJAMII_ADMIN_PASSWORD = "a-long-private-passphrase"
python manage.py create_admin --email you@example.org
Remove-Item Env:JENGAJAMII_ADMIN_PASSWORD
```

The password is validated against the platform rules and is never printed. Add `--require-password-change`
to force a change at first login anyway.

**Option C: hidden prompt**

```powershell
python manage.py create_admin --email you@example.org --prompt
```

All values may alternatively come from `JENGAJAMII_ADMIN_EMAIL`, `JENGAJAMII_ADMIN_FIRST_NAME` and
`JENGAJAMII_ADMIN_LAST_NAME`, which suits deployment pipelines.

## 2. On a deployed server (Render)

Open the backend service's **Shell** tab and run the same command (Option A is best, because nothing secret has
to be placed in the service's environment). Copy the temporary password from the shell output, sign in at
`https://<your-frontend>/login`, and change it when prompted.

## 3. Create additional administrators

Run the same command with a different `--email`. An existing administrator can do this too, but it needs shell
access; there is deliberately no web page for it.

An existing **non-admin** account is never promoted silently. To promote one on purpose:

```powershell
python manage.py create_admin --email someone@example.org --promote
```

## 4. Change your password

Any signed-in user can change their password at `/change-password` (current password required).

## 5. Recover a lost administrator password

If you cannot sign in and have shell access:

```powershell
python manage.py create_admin --email you@example.org --reset-password
```

This sets a new generated temporary password (printed once) and forces a change at next login. The email
password-reset link (`/forgot-password`) also works for administrators if email delivery is configured.

## Security behaviour

- Public registration can only ever create a **Citizen**; a `role` field in the request is rejected.
- Profile updates cannot change `role`, `is_staff` or `must_change_password`.
- Passwords need at least 10 characters and must pass Django's common/numeric/similarity checks.
- Login and password-change requests are rate limited (`AUTH_THROTTLE_RATE`, default 10 per minute per client).
- While a temporary password is in use, every API call except `me`, `csrf`, `logout` and `change-password`
  returns `403 password_change_required`, and the Django `/admin/` site is blocked too.
- Two-factor authentication for administrators is **not implemented yet** (see the change tracker).
