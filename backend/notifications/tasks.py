"""
Celery tasks for notification dispatch.
Handles bulk notification sending as background jobs.
"""
from celery import shared_task


@shared_task(name='notifications.send_bulk')
def send_bulk_notifications_task(recipient_ids, title, message, link=''):
    """
    Create notifications for multiple recipients in bulk.
    Useful for company-wide announcements or batch operations.

    Args:
        recipient_ids: List of user IDs to notify.
        title: Notification title.
        message: Notification body text.
        link: Optional deep link (e.g., '/documents').
    """
    from notifications.models import Notification

    notifications = [
        Notification(
            recipient_id=uid,
            title=title,
            message=message,
            link=link,
        )
        for uid in recipient_ids
    ]
    created = Notification.objects.bulk_create(notifications)

    return {
        'sent_count': len(created),
        'recipient_count': len(recipient_ids),
    }


@shared_task(name='notifications.cleanup_old')
def cleanup_old_notifications_task(days_old=90):
    """
    Remove read notifications older than `days_old` days.
    Schedule via Celery Beat for weekly cleanup.
    """
    from datetime import timedelta
    from django.utils import timezone
    from notifications.models import Notification

    cutoff = timezone.now() - timedelta(days=days_old)
    deleted_count, _ = Notification.objects.filter(
        is_read=True,
        created_at__lt=cutoff,
    ).delete()

    return {
        'deleted_count': deleted_count,
        'cutoff_date': str(cutoff.date()),
    }
