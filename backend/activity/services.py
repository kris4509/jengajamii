from accounts.models import User

from .models import AuditEvent, Notification


def notify_user(
    recipient: User | None,
    *,
    kind: str,
    title: str,
    message: str,
    target_url: str = '/dashboard',
) -> Notification | None:
    if recipient is None:
        return None
    return Notification.objects.create(
        recipient=recipient,
        kind=kind,
        title=title,
        message=message[:500],
        target_url=target_url,
    )


def record_audit_event(
    actor: User,
    *,
    action: str,
    entity_type: str,
    entity_id: int,
    summary: str,
    details: dict[str, str | int | bool] | None = None,
) -> AuditEvent:
    return AuditEvent.objects.create(
        actor=actor,
        actor_email=actor.email,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        summary=summary[:240],
        details=details or {},
    )
