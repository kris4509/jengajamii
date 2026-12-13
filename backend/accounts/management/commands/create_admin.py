"""Create or recover a JengaJamii administrator account securely.

Examples (PowerShell, from the backend folder):

    # Generated temporary password, printed once, change forced on first login
    python manage.py create_admin --email you@example.org

    # Password supplied through the environment (never through the command line)
    $env:JENGAJAMII_ADMIN_PASSWORD = "a-long-private-passphrase"
    python manage.py create_admin --email you@example.org

    # Recover access: set a new temporary password for an existing administrator
    python manage.py create_admin --email you@example.org --reset-password

Passwords are never hardcoded, never accepted as command-line arguments (they
would appear in shell history), and are hashed by Django's password system.
"""

import getpass
import os
import secrets

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.core.validators import validate_email
from django.db import transaction

from accounts.models import User

ENV_EMAIL = 'JENGAJAMII_ADMIN_EMAIL'
ENV_PASSWORD = 'JENGAJAMII_ADMIN_PASSWORD'
ENV_FIRST_NAME = 'JENGAJAMII_ADMIN_FIRST_NAME'
ENV_LAST_NAME = 'JENGAJAMII_ADMIN_LAST_NAME'


class Command(BaseCommand):
    help = 'Create an administrator account, or recover an existing one, without hardcoded credentials.'

    def add_arguments(self, parser):
        parser.add_argument('--email', help=f'Administrator email (or set {ENV_EMAIL}).')
        parser.add_argument('--first-name', help=f'First name (or set {ENV_FIRST_NAME}).')
        parser.add_argument('--last-name', help=f'Last name (or set {ENV_LAST_NAME}).')
        parser.add_argument(
            '--prompt',
            action='store_true',
            help='Type the password at a hidden prompt instead of reading it from the environment.',
        )
        parser.add_argument(
            '--require-password-change',
            action='store_true',
            help='Force a password change at first login even for a supplied password.',
        )
        parser.add_argument(
            '--reset-password',
            action='store_true',
            help='Recovery: set a new password for an existing administrator.',
        )
        parser.add_argument(
            '--promote',
            action='store_true',
            help='Explicitly promote an existing non-administrator account to administrator.',
        )

    def handle(self, *args, **options):
        email = (options['email'] or os.getenv(ENV_EMAIL, '')).strip().lower()
        if not email:
            raise CommandError(f'Provide --email or set {ENV_EMAIL}.')
        try:
            validate_email(email)
        except ValidationError as error:
            raise CommandError(f'"{email}" is not a valid email address.') from error

        first_name = options['first_name'] or os.getenv(ENV_FIRST_NAME, '') or 'Platform'
        last_name = options['last_name'] or os.getenv(ENV_LAST_NAME, '') or 'Administrator'

        existing = User.objects.filter(email__iexact=email).first()
        wants_new_password = existing is None or options['reset_password']

        if existing is not None and not wants_new_password:
            self._handle_existing_without_password(existing, options)
            return

        password, generated = self._obtain_password(
            options,
            User(email=email, first_name=first_name, last_name=last_name),
        )
        must_change = generated or options['require_password_change']

        with transaction.atomic():
            if existing is None:
                user = User.objects.create_superuser(
                    email,
                    password,
                    first_name=first_name,
                    last_name=last_name,
                    must_change_password=must_change,
                )
                action = 'Created'
            else:
                user = self._prepare_existing(existing, options)
                user.set_password(password)
                user.must_change_password = must_change
                user.save()
                action = 'Reset the password for'

        self._report(action, user, password if generated else None, must_change)

    def _handle_existing_without_password(self, user, options):
        if user.role == User.Role.ADMINISTRATOR:
            self.stdout.write(
                f'Administrator {user.email} already exists. No changes made. '
                'Use --reset-password to recover access.'
            )
            return
        if not options['promote']:
            raise CommandError(
                f'{user.email} is an existing {user.role} account. '
                'Nothing was changed. Re-run with --promote to make it an administrator.'
            )
        with transaction.atomic():
            self._prepare_existing(user, options).save()
        self.stdout.write(
            self.style.SUCCESS(
                f'Promoted {user.email} to administrator. Their existing password is unchanged.'
            )
        )

    def _prepare_existing(self, user, options):
        if user.role != User.Role.ADMINISTRATOR:
            if not options['promote']:
                raise CommandError(
                    f'{user.email} is an existing {user.role} account. '
                    'Re-run with --promote to make it an administrator.'
                )
            user.role = User.Role.ADMINISTRATOR
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        return user

    def _obtain_password(self, options, user):
        """Return (password, generated). Supplied passwords are validated, never echoed."""
        if options['prompt']:
            password = getpass.getpass('Administrator password: ')
            confirm = getpass.getpass('Confirm password: ')
            if password != confirm:
                raise CommandError('Passwords do not match.')
        else:
            password = os.getenv(ENV_PASSWORD, '')

        if password:
            try:
                validate_password(password, user=user)
            except ValidationError as error:
                raise CommandError(
                    'That password is not strong enough: ' + ' '.join(error.messages)
                ) from error
            return password, False

        for _ in range(10):
            candidate = secrets.token_urlsafe(18)
            try:
                validate_password(candidate, user=user)
            except ValidationError:
                continue
            return candidate, True
        raise CommandError('Could not generate a valid temporary password. Try again.')

    def _report(self, action, user, generated_password, must_change):
        login_url = f'{settings.FRONTEND_URL.rstrip("/")}/login'
        self.stdout.write(self.style.SUCCESS(f'{action} administrator {user.email}.'))
        self.stdout.write(f'Login URL: {login_url}')
        self.stdout.write(f'Email:     {user.email}')
        if generated_password:
            self.stdout.write('')
            self.stdout.write(self.style.WARNING('TEMPORARY PASSWORD (shown once, not stored anywhere):'))
            self.stdout.write(f'    {generated_password}')
            self.stdout.write('')
        else:
            self.stdout.write('Password:  (the password you supplied; it is not displayed)')
        if must_change:
            self.stdout.write('You will be required to choose a new password at first login.')
