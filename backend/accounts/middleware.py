from django.http import HttpResponseForbidden, JsonResponse

# API paths a user with a temporary password may still call, so they can load
# their session, change the password, or sign out.
_ALLOWED_API_PATHS = frozenset(
    {
        '/api/v1/auth/csrf/',
        '/api/v1/auth/me/',
        '/api/v1/auth/logout/',
        '/api/v1/auth/change-password/',
    }
)


class PasswordChangeRequiredMiddleware:
    """Block everything except password change while a temporary password is in use.

    This is enforced on the server so it cannot be bypassed by editing the
    frontend. It applies to the JSON API and to the Django admin site.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        user = getattr(request, 'user', None)
        if (
            user is not None
            and user.is_authenticated
            and getattr(user, 'must_change_password', False)
        ):
            path = request.path
            if path.startswith('/api/') and path not in _ALLOWED_API_PATHS:
                return JsonResponse(
                    {
                        'detail': 'You must change your temporary password before continuing.',
                        'code': 'password_change_required',
                    },
                    status=403,
                )
            if path.startswith('/admin/') and not path.startswith('/admin/logout'):
                return HttpResponseForbidden(
                    'Change your temporary password on the JengaJamii site before using this page.'
                )
        return self.get_response(request)
