from decimal import Decimal
from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _


class Shift(models.Model):
    name = models.CharField(_('name'), max_length=100, unique=True)
    code = models.CharField(_('code'), max_length=30, unique=True)
    start_time = models.TimeField(_('start time'))
    end_time = models.TimeField(_('end time'))
    break_duration_minutes = models.PositiveSmallIntegerField(_('break duration (minutes)'), default=0)
    grace_period_minutes = models.PositiveSmallIntegerField(_('grace period (minutes)'), default=0)
    is_overnight = models.BooleanField(_('overnight shift'), default=False)
    is_active = models.BooleanField(_('is active'), default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.code})'


class WorkSchedule(models.Model):
    name = models.CharField(_('name'), max_length=120, unique=True)
    code = models.CharField(_('code'), max_length=30, unique=True)
    shift = models.ForeignKey(Shift, on_delete=models.PROTECT, related_name='work_schedules')
    # Python weekday numbers: Monday=0 through Sunday=6.
    working_days = models.JSONField(_('working days'), default=list)
    is_active = models.BooleanField(_('is active'), default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def clean(self):
        super().clean()
        if not isinstance(self.working_days, list) or any(
            not isinstance(day, int) or day < 0 or day > 6 for day in self.working_days
        ):
            from django.core.exceptions import ValidationError
            raise ValidationError({'working_days': 'Working days must be a list of weekday numbers from 0 to 6.'})

    def __str__(self):
        return f'{self.name} ({self.code})'


class EmployeeScheduleAssignment(models.Model):
    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='schedule_assignments', verbose_name=_('employee'),
    )
    work_schedule = models.ForeignKey(
        WorkSchedule, on_delete=models.PROTECT,
        related_name='employee_assignments', verbose_name=_('work schedule'),
    )
    effective_from = models.DateField(_('effective from'), db_index=True)
    effective_to = models.DateField(_('effective to'), null=True, blank=True, db_index=True)
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        related_name='created_schedule_assignments', verbose_name=_('assigned by'),
    )
    notes = models.TextField(_('notes'), blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-effective_from', '-created_at']
        constraints = [
            models.CheckConstraint(
                condition=models.Q(effective_to__isnull=True) | models.Q(effective_to__gte=models.F('effective_from')),
                name='schedule_assignment_valid_date_range',
            ),
        ]
        indexes = [models.Index(fields=['employee', '-effective_from'], name='att_sched_emp_effective_idx')]

    def clean(self):
        super().clean()
        if self.effective_to and self.effective_to < self.effective_from:
            from django.core.exceptions import ValidationError
            raise ValidationError({'effective_to': 'Effective end date cannot be before the start date.'})

    def __str__(self):
        return f'{self.employee.full_name} - {self.work_schedule.name} from {self.effective_from}'


class AttendanceRecord(models.Model):
    class Status(models.TextChoices):
        PRESENT = 'PRESENT', _('Present')
        HALF_DAY = 'HALF_DAY', _('Half Day')
        ON_LEAVE = 'ON_LEAVE', _('On Leave')
        ABSENT = 'ABSENT', _('Absent')
        UNPAID_LEAVE = 'UNPAID_LEAVE', _('Unpaid Leave')
        HOLIDAY = 'HOLIDAY', _('Holiday')
        WEEKEND = 'WEEKEND', _('Weekend')

    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='attendance_records',
        verbose_name=_('employee'),
    )
    date = models.DateField(_('date'), db_index=True)
    check_in = models.DateTimeField(_('check-in time'), null=True, blank=True)
    check_out = models.DateTimeField(_('check-out time'), null=True, blank=True)
    status = models.CharField(
        _('status'),
        max_length=20,
        choices=Status.choices,
        default=Status.PRESENT,
        db_index=True,
    )
    work_duration_hours = models.DecimalField(
        _('work duration (hours)'),
        max_digits=5,
        decimal_places=2,
        default=Decimal('0.00'),
    )
    ip_address = models.CharField(_('IP address'), max_length=45, blank=True)
    latitude = models.DecimalField(
        _('latitude'),
        max_digits=12,
        decimal_places=7,
        null=True,
        blank=True,
    )
    longitude = models.DecimalField(
        _('longitude'),
        max_digits=12,
        decimal_places=7,
        null=True,
        blank=True,
    )
    notes = models.TextField(_('notes'), blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-check_in']
        constraints = [
            models.UniqueConstraint(
                fields=['employee', 'date'],
                name='unique_employee_attendance_date',
            )
        ]
        verbose_name = _('attendance record')
        verbose_name_plural = _('attendance records')

    def __str__(self):
        return f"{self.employee.email} - {self.date} [{self.status}]"

    @property
    def is_checked_in(self) -> bool:
        return self.check_in is not None and self.check_out is None

    @property
    def is_completed(self) -> bool:
        return self.check_in is not None and self.check_out is not None

    def calculate_duration(self) -> Decimal:
        if self.check_in and self.check_out:
            delta = self.check_out - self.check_in
            hours = Decimal(str(round(delta.total_seconds() / 3600.0, 2)))
            return max(Decimal('0.00'), hours)
        return Decimal('0.00')
