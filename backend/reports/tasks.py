"""
Celery tasks for report generation.
Handles heavy analytical report computation in the background.
"""
from celery import shared_task


@shared_task(name='reports.generate_leave_summary')
def generate_leave_summary_report_task(year, user_id=None):
    """
    Generate a comprehensive leave summary report for the given year.
    Optionally scoped to a manager's team.
    Returns the computed report data.
    """
    from django.db.models import Count, Sum, Q
    from django.contrib.auth import get_user_model
    from leave.models import LeaveRequest, LeaveBalance

    User = get_user_model()

    req_qs = LeaveRequest.objects.filter(start_date__year=year)
    bal_qs = LeaveBalance.objects.filter(year=year)

    if user_id:
        user = User.objects.filter(pk=user_id).first()
        if user and not user.is_admin_or_hr and user.is_manager:
            req_qs = req_qs.filter(
                Q(employee=user) | Q(employee__profile__manager=user)
            )
            bal_qs = bal_qs.filter(
                Q(employee=user) | Q(employee__profile__manager=user)
            )

    status_counts = req_qs.values('status').annotate(count=Count('id'))
    status_map = {item['status']: item['count'] for item in status_counts}

    leave_type_days = list(
        req_qs.filter(status=LeaveRequest.Status.APPROVED)
        .values('leave_type__name', 'leave_type__code')
        .annotate(total_days=Sum('duration_days'), request_count=Count('id'))
        .order_by('-total_days')
    )

    dept_breakdown = list(
        req_qs.filter(
            status=LeaveRequest.Status.APPROVED,
            employee__profile__department__isnull=False,
        )
        .values('employee__profile__department__name')
        .annotate(total_days=Sum('duration_days'), request_count=Count('id'))
        .order_by('-total_days')
    )

    total_requests = req_qs.count()
    total_approved_days = (
        req_qs.filter(status=LeaveRequest.Status.APPROVED)
        .aggregate(sum=Sum('duration_days'))['sum'] or 0.0
    )

    return {
        'year': year,
        'summary': {
            'total_requests': total_requests,
            'total_pending': status_map.get('PENDING', 0),
            'total_approved': status_map.get('APPROVED', 0),
            'total_rejected': status_map.get('REJECTED', 0),
            'total_cancelled': status_map.get('CANCELLED', 0),
            'total_approved_days': float(total_approved_days),
        },
        'by_leave_type': [
            {
                'name': item['leave_type__name'],
                'code': item['leave_type__code'],
                'total_days': float(item['total_days'] or 0),
                'request_count': item['request_count'],
            }
            for item in leave_type_days
        ],
        'by_department': [
            {
                'department': item['employee__profile__department__name'],
                'total_days': float(item['total_days'] or 0),
                'request_count': item['request_count'],
            }
            for item in dept_breakdown
        ],
    }
