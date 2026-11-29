from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _


class Department(models.Model):
    name = models.CharField(_('name'), max_length=100, unique=True)
    description = models.TextField(_('description'), blank=True)
    is_active = models.BooleanField(_('is active'), default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        verbose_name = _('department')
        verbose_name_plural = _('departments')

    def __str__(self):
        return self.name


class Branch(models.Model):
    name = models.CharField(_('name'), max_length=120, unique=True)
    code = models.CharField(_('code'), max_length=30, unique=True)
    address = models.TextField(_('address'), blank=True)
    city = models.CharField(_('city'), max_length=100, blank=True)
    country = models.CharField(_('country'), max_length=100, default='India')
    is_active = models.BooleanField(_('is active'), default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.code})'


class Designation(models.Model):
    name = models.CharField(_('name'), max_length=120, unique=True)
    code = models.CharField(_('code'), max_length=30, unique=True)
    description = models.TextField(_('description'), blank=True)
    level = models.PositiveSmallIntegerField(_('career level'), default=1)
    is_active = models.BooleanField(_('is active'), default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['level', 'name']

    def __str__(self):
        return self.name


class EmployeeProfile(models.Model):
    class EmploymentStatus(models.TextChoices):
        ACTIVE = 'ACTIVE', _('Active')
        ON_NOTICE = 'ON_NOTICE', _('On notice')
        ON_LEAVE = 'ON_LEAVE', _('On leave')
        EXITED = 'EXITED', _('Exited')
        SUSPENDED = 'SUSPENDED', _('Suspended')

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='profile',
        verbose_name=_('user'),
    )
    employee_code = models.CharField(
        _('employee code'),
        max_length=30,
        unique=True,
        db_index=True,
    )
    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='employees',
        verbose_name=_('department'),
    )
    branch = models.ForeignKey(
        Branch,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='employees',
        verbose_name=_('branch'),
    )
    designation_ref = models.ForeignKey(
        Designation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='employees',
        verbose_name=_('designation reference'),
    )
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='managed_employees',
        verbose_name=_('reporting manager'),
    )
    designation = models.CharField(_('designation'), max_length=100, blank=True)
    employment_status = models.CharField(
        _('employment status'), max_length=20, choices=EmploymentStatus.choices,
        default=EmploymentStatus.ACTIVE, db_index=True,
    )
    exit_date = models.DateField(_('exit date'), null=True, blank=True)
    exit_reason = models.TextField(_('exit reason'), blank=True)
    joining_date = models.DateField(_('joining date'), null=True, blank=True)
    phone_number = models.CharField(_('phone number'), max_length=20, blank=True)
    address = models.TextField(_('address'), blank=True)
    emergency_contact = models.CharField(_('emergency contact'), max_length=100, blank=True)
    blood_group = models.CharField(_('blood group'), max_length=5, blank=True)
    avatar = models.TextField(_('avatar'), blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['employee_code']
        verbose_name = _('employee profile')
        verbose_name_plural = _('employee profiles')

    def __str__(self):
        return f"{self.employee_code} - {self.user.full_name}"


class EmployeeLifecycleEvent(models.Model):
    class EventType(models.TextChoices):
        JOINED = 'JOINED', _('Joined')
        TRANSFERRED = 'TRANSFERRED', _('Transferred')
        PROMOTED = 'PROMOTED', _('Promoted')
        STATUS_CHANGED = 'STATUS_CHANGED', _('Status changed')
        EXITED = 'EXITED', _('Exited')
        NOTE = 'NOTE', _('Note')

    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='lifecycle_events', verbose_name=_('employee'),
    )
    event_type = models.CharField(_('event type'), max_length=30, choices=EventType.choices)
    effective_date = models.DateField(_('effective date'))
    summary = models.CharField(_('summary'), max_length=240)
    details = models.JSONField(_('details'), default=dict, blank=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        related_name='recorded_lifecycle_events', verbose_name=_('recorded by'),
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-effective_date', '-created_at']
        indexes = [
            models.Index(
                fields=['employee', '-effective_date'],
                name='org_emp_lifecycle_emp_date_idx',
            )
        ]

    def __str__(self):
        return f'{self.employee.full_name} - {self.event_type} - {self.effective_date}'


class Holiday(models.Model):
    date = models.DateField(_('date'), unique=True, db_index=True)
    name = models.CharField(_('holiday name'), max_length=150)
    description = models.TextField(_('description'), blank=True)
    is_active = models.BooleanField(_('is active'), default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date']
        verbose_name = _('holiday')
        verbose_name_plural = _('holidays')

    def __str__(self):
        return f"{self.date} - {self.name}"
