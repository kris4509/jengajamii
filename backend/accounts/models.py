from typing import Generic, Self, TypeVar

from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.db import models


UserType = TypeVar('UserType', bound='User')


class UserManager(BaseUserManager[UserType], Generic[UserType]):
    use_in_migrations = True

    def create_user(
        self,
        email: str,
        password: str | None = None,
        **extra_fields: object,
    ) -> UserType:
        if not email:
            raise ValueError('An email address is required.')
        email = self.normalize_email(email).strip().lower()
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(
        self,
        email: str,
        password: str | None = None,
        **extra_fields: object,
    ) -> UserType:
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields['role'] = User.Role.ADMINISTRATOR
        if not extra_fields['is_staff']:
            raise ValueError('A superuser must have is_staff=True.')
        if not extra_fields['is_superuser']:
            raise ValueError('A superuser must have is_superuser=True.')
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    class Role(models.TextChoices):
        CITIZEN = 'citizen', 'Citizen'
        ORGANISATION = 'organisation', 'Organisation'
        ADMINISTRATOR = 'administrator', 'Administrator'

    username = None
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=30, blank=True)
    role = models.CharField(
        max_length=24,
        choices=Role.choices,
        default=Role.CITIZEN,
        db_index=True,
    )
    must_change_password = models.BooleanField(
        default=False,
        help_text='Set for accounts created with a temporary password. '
        'The user must choose a new password before using the platform.',
    )

    objects: UserManager[Self] = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.email

    def save(self, *args, **kwargs):
        self.email = self.email.strip().lower()
        return super().save(*args, **kwargs)
