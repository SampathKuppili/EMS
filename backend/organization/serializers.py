from rest_framework import serializers
from organization.models import Branch, Department, Designation, EmployeeLifecycleEvent, EmployeeProfile, Holiday
from accounts.serializers import BasicUserSerializer


class DepartmentSerializer(serializers.ModelSerializer):
    employee_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = ['id', 'name', 'description', 'is_active', 'employee_count', 'created_at', 'updated_at']

    def get_employee_count(self, obj) -> int:
        if hasattr(obj, 'employee_count'):
            return obj.employee_count
        return obj.employees.filter(user__is_active=True).count()


class HolidaySerializer(serializers.ModelSerializer):
    class Meta:
        model = Holiday
        fields = ['id', 'date', 'name', 'description', 'is_active', 'created_at']


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = ['id', 'name', 'code', 'address', 'city', 'country', 'is_active', 'created_at', 'updated_at']


class DesignationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Designation
        fields = ['id', 'name', 'code', 'description', 'level', 'is_active', 'created_at', 'updated_at']


class EmployeeLifecycleEventSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.full_name', read_only=True)

    class Meta:
        model = EmployeeLifecycleEvent
        fields = [
            'id', 'employee', 'employee_name', 'event_type', 'effective_date',
            'summary', 'details', 'recorded_by', 'recorded_by_name', 'created_at',
        ]
        read_only_fields = ['employee', 'recorded_by']


class EmployeeProfileSerializer(serializers.ModelSerializer):
    user_details = BasicUserSerializer(source='user', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    designation_name = serializers.CharField(source='designation_ref.name', read_only=True)
    manager_name = serializers.CharField(source='manager.full_name', read_only=True)

    class Meta:
        model = EmployeeProfile
        fields = [
            'id',
            'user',
            'user_details',
            'employee_code',
            'department',
            'department_name',
            'branch',
            'branch_name',
            'manager',
            'manager_name',
            'designation',
            'designation_ref',
            'designation_name',
            'employment_status',
            'exit_date',
            'exit_reason',
            'joining_date',
            'phone_number',
            'address',
            'emergency_contact',
            'avatar',
            'created_at',
            'updated_at',
        ]
