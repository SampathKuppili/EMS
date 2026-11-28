"""
Celery tasks for attendance management.
Handles nightly auto-classification of attendance records.
"""
from celery import shared_task


@shared_task(bind=True, name='attendance.auto_classify')
def auto_classify_attendance_task(self, target_date_str=None):
    """
    Auto-classify attendance records for employees without check-ins.
    Marks them as HOLIDAY, WEEKEND, ON_LEAVE, or ABSENT.
    Can be triggered manually from HR panel or scheduled nightly via Celery Beat.
    """
    from datetime import date as date_cls
    from attendance.services import auto_classify_absences_for_date

    target_date = None
    if target_date_str:
        target_date = date_cls.fromisoformat(target_date_str)

    classified_count = auto_classify_absences_for_date(target_date)

    return {
        'date': str(target_date or 'today'),
        'classified_count': classified_count,
        'message': f'Successfully classified {classified_count} attendance records.',
    }
