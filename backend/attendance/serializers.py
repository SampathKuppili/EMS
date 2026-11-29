from decimal import Decimal
from rest_framework import serializers

from .models import AttendanceRecord, EmployeeScheduleAssignment, Shift, WorkSchedule


class ShiftSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shift
        fields = [
            'id', 'name', 'code', 'start_time', 'end_time',
            'break_duration_minutes', 'grace_period_minutes',
            'is_overnight', 'is_active', 'created_at', 'updated_at',
        ]


class WorkScheduleSerializer(serializers.ModelSerializer):
    shift_name = serializers.CharField(source='shift.name', read_only=True)

    class Meta:
        model = WorkSchedule
        fields = [
            'id', 'name', 'code', 'shift', 'shift_name', 'working_days',
            'is_active', 'created_at', 'updated_at',
        ]

    def validate_working_days(self, value):
        if not isinstance(value, list) or any(
            not isinstance(day, int) or day < 0 or day > 6 for day in value
        ):
            raise serializers.ValidationError('Use weekday numbers from 0 (Monday) to 6 (Sunday).')
        if len(set(value)) != len(value):
            raise serializers.ValidationError('Working days cannot contain duplicates.')
        return sorted(value)


class EmployeeScheduleAssignmentSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    work_schedule_name = serializers.CharField(source='work_schedule.name', read_only=True)
    assigned_by_name = serializers.CharField(source='assigned_by.full_name', read_only=True)

    class Meta:
        model = EmployeeScheduleAssignment
        fields = [
            'id', 'employee', 'employee_name', 'work_schedule', 'work_schedule_name',
            'effective_from', 'effective_to', 'assigned_by', 'assigned_by_name',
            'notes', 'created_at',
        ]
        read_only_fields = ['assigned_by']

    def validate(self, attrs):
        effective_to = attrs.get('effective_to')
        effective_from = attrs.get('effective_from')
        if self.instance:
            effective_from = effective_from or self.instance.effective_from
            effective_to = effective_to if 'effective_to' in attrs else self.instance.effective_to
        if effective_to and effective_from and effective_to < effective_from:
            raise serializers.ValidationError({'effective_to': 'Effective end date cannot be before the start date.'})
        return attrs


class AttendanceRecordSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()
    employee_email = serializers.SerializerMethodField()
    employee_code = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    is_checked_in = serializers.BooleanField(read_only=True)
    is_completed = serializers.BooleanField(read_only=True)

    class Meta:
        model = AttendanceRecord
        fields = [
            'id',
            'employee',
            'employee_name',
            'employee_email',
            'employee_code',
            'department_name',
            'date',
            'check_in',
            'check_out',
            'status',
            'status_display',
            'work_duration_hours',
            'ip_address',
            'latitude',
            'longitude',
            'notes',
            'is_checked_in',
            'is_completed',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'employee',
            'employee_name',
            'employee_email',
            'employee_code',
            'department_name',
            'status_display',
            'work_duration_hours',
            'ip_address',
            'latitude',
            'longitude',
            'is_checked_in',
            'is_completed',
            'created_at',
            'updated_at',
        ]

    def get_employee_name(self, obj) -> str:
        return obj.employee.full_name if obj.employee else ""

    def get_employee_email(self, obj) -> str:
        return obj.employee.email if obj.employee else ""

    def get_employee_code(self, obj) -> str:
        profile = getattr(obj.employee, 'profile', None)
        return profile.employee_code if profile else ""

    def get_department_name(self, obj) -> str:
        profile = getattr(obj.employee, 'profile', None)
        if profile and profile.department:
            return profile.department.name
        return ""


class TodayAttendanceStatusSerializer(serializers.Serializer):
    date = serializers.DateField()
    status_label = serializers.CharField()
    can_check_in = serializers.BooleanField()
    can_check_out = serializers.BooleanField()
    is_holiday = serializers.BooleanField()
    holiday_name = serializers.CharField(allow_null=True, required=False)
    is_weekend = serializers.BooleanField()
    is_on_leave = serializers.BooleanField()
    leave_name = serializers.CharField(allow_null=True, required=False)
    is_half_day_leave = serializers.BooleanField()
    schedule_name = serializers.CharField(allow_null=True, required=False)
    shift_name = serializers.CharField(allow_null=True, required=False)
    record = AttendanceRecordSerializer(allow_null=True)
    elapsed_seconds = serializers.IntegerField(default=0)


class CheckInActionSerializer(serializers.Serializer):
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    latitude = serializers.FloatField(required=False, allow_null=True, default=None)
    longitude = serializers.FloatField(required=False, allow_null=True, default=None)

    def validate_latitude(self, value):
        if value is None:
            return None
        if not (-90 <= value <= 90):
            raise serializers.ValidationError("Latitude must be between -90 and 90 degrees.")
        return Decimal(str(round(value, 7)))

    def validate_longitude(self, value):
        if value is None:
            return None
        if not (-180 <= value <= 180):
            raise serializers.ValidationError("Longitude must be between -180 and 180 degrees.")
        return Decimal(str(round(value, 7)))


class CheckOutActionSerializer(serializers.Serializer):
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class AutoClassifyRequestSerializer(serializers.Serializer):
    date = serializers.DateField(required=False, default=None)


class AttendanceSummarySerializer(serializers.Serializer):
    period_start = serializers.DateField()
    period_end = serializers.DateField()
    total_records = serializers.IntegerField()
    present_days = serializers.IntegerField()
    half_days = serializers.IntegerField()
    on_leave_days = serializers.IntegerField()
    absent_days = serializers.IntegerField()
    holiday_days = serializers.IntegerField()
    weekend_days = serializers.IntegerField()
    total_work_hours = serializers.DecimalField(max_digits=7, decimal_places=2)
    avg_work_hours_per_present_day = serializers.DecimalField(max_digits=5, decimal_places=2)
