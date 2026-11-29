from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from accounts.models import User
from organization.models import Branch, Department, Designation, EmployeeProfile


class BasicUserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'full_name', 'role', 'is_active']
        read_only_fields = ['id', 'email', 'role', 'is_active']


class EmployeeProfileNestedSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    designation_name = serializers.CharField(source='designation_ref.name', read_only=True)
    manager_name = serializers.CharField(source='manager.full_name', read_only=True)
    manager_email = serializers.CharField(source='manager.email', read_only=True)

    class Meta:
        model = EmployeeProfile
        fields = [
            'id',
            'employee_code',
            'department',
            'department_name',
            'branch',
            'branch_name',
            'manager',
            'manager_name',
            'manager_email',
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
            'blood_group',
            'avatar',
            'created_at',
            'updated_at',
        ]


class UserDetailSerializer(serializers.ModelSerializer):
    profile = EmployeeProfileNestedSerializer(read_only=True)
    full_name = serializers.CharField(read_only=True)
    is_admin = serializers.BooleanField(read_only=True)
    is_hr = serializers.BooleanField(read_only=True)
    is_manager = serializers.BooleanField(read_only=True)
    is_employee = serializers.BooleanField(read_only=True)
    is_intern = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'first_name',
            'last_name',
            'full_name',
            'role',
            'is_active',
            'is_staff',
            'is_admin',
            'is_hr',
            'is_manager',
            'is_employee',
            'is_intern',
            'date_joined',
            'profile',
        ]
        read_only_fields = ['id', 'email', 'role', 'is_staff', 'date_joined']


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Adds full user details and employee profile to the JWT token response in a single hop."""

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user
        data['user'] = UserDetailSerializer(user).data
        return data


class EmployeeSelfUpdateSerializer(serializers.ModelSerializer):
    """Permits employee to update personal contact info, name, and profile avatar."""
    phone_number = serializers.CharField(source='profile.phone_number', required=False, allow_blank=True)
    address = serializers.CharField(source='profile.address', required=False, allow_blank=True)
    emergency_contact = serializers.CharField(source='profile.emergency_contact', required=False, allow_blank=True)
    avatar = serializers.CharField(source='profile.avatar', required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'phone_number', 'address', 'emergency_contact', 'avatar']

    def validate_avatar(self, value):
        if not value:
            return ''
        if len(value) > 3 * 1024 * 1024:
            raise serializers.ValidationError('Avatar image data exceeds maximum allowed size (2MB).')
        allowed_prefixes = ('/avatars/', 'data:image/png;base64,', 'data:image/jpeg;base64,', 'data:image/jpg;base64,', 'data:image/webp;base64,', 'data:image/gif;base64,')
        if not value.startswith(allowed_prefixes):
            raise serializers.ValidationError('Invalid avatar format. Choose a preset avatar or upload PNG/JPG/WEBP/GIF.')
        return value

    def update(self, instance, validated_data):
        profile_data = validated_data.pop('profile', {})
        instance.first_name = validated_data.get('first_name', instance.first_name)
        instance.last_name = validated_data.get('last_name', instance.last_name)
        instance.save()

        profile, _ = EmployeeProfile.objects.get_or_create(
            user=instance,
            defaults={'employee_code': f"EMP-{instance.id:04d}"}
        )
        for attr, value in profile_data.items():
            setattr(profile, attr, value)
        profile.save()
        return instance


class HRUserCreateUpdateSerializer(serializers.ModelSerializer):
    """For HR creating or managing user accounts and profiles."""
    password = serializers.CharField(write_only=True, required=False)
    employee_code = serializers.CharField(required=False, write_only=True)
    department_id = serializers.PrimaryKeyRelatedField(
        queryset=Department.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    branch_id = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.all(), required=False, allow_null=True, write_only=True)
    designation_id = serializers.PrimaryKeyRelatedField(queryset=Designation.objects.all(), required=False, allow_null=True, write_only=True)
    employment_status = serializers.ChoiceField(choices=EmployeeProfile.EmploymentStatus.choices, required=False)
    exit_date = serializers.DateField(required=False, allow_null=True)
    exit_reason = serializers.CharField(required=False, allow_blank=True)
    manager_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    designation = serializers.CharField(required=False, allow_blank=True, write_only=True)
    joining_date = serializers.DateField(required=False, allow_null=True, write_only=True)
    phone_number = serializers.CharField(required=False, allow_blank=True, write_only=True)
    emergency_contact = serializers.CharField(required=False, allow_blank=True, write_only=True)
    blood_group = serializers.CharField(required=False, allow_blank=True, write_only=True)
    avatar = serializers.CharField(required=False, allow_blank=True, write_only=True)
    profile = EmployeeProfileNestedSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'password',
            'employee_code',
            'department_id',
            'branch_id',
            'designation_id',
            'employment_status',
            'exit_date',
            'exit_reason',
            'manager_id',
            'designation',
            'joining_date',
            'phone_number',
            'emergency_contact',
            'blood_group',
            'avatar',
            'profile',
        ]

    def create(self, validated_data):
        password = validated_data.pop('password', 'TemporaryPass123!')
        emp_code = validated_data.pop('employee_code', None)
        dept = validated_data.pop('department_id', None)
        branch = validated_data.pop('branch_id', None)
        designation_ref = validated_data.pop('designation_id', None)
        employment_status = validated_data.pop('employment_status', EmployeeProfile.EmploymentStatus.ACTIVE)
        exit_date = validated_data.pop('exit_date', None)
        exit_reason = validated_data.pop('exit_reason', '')
        manager = validated_data.pop('manager_id', None)
        designation = validated_data.pop('designation', '')
        joining_date = validated_data.pop('joining_date', None)
        phone = validated_data.pop('phone_number', '')
        emergency_contact = validated_data.pop('emergency_contact', '')
        blood_group = validated_data.pop('blood_group', '')
        avatar = validated_data.pop('avatar', '')

        user = User.objects.create_user(password=password, **validated_data)
        if not emp_code:
            emp_code = f"EMP-{user.id:04d}"

        EmployeeProfile.objects.create(
            user=user,
            employee_code=emp_code,
            department=dept,
            branch=branch,
            designation_ref=designation_ref,
            manager=manager,
            designation=designation,
            joining_date=joining_date,
            phone_number=phone,
            emergency_contact=emergency_contact,
            blood_group=blood_group,
            avatar=avatar,
            employment_status=employment_status,
            exit_date=exit_date,
            exit_reason=exit_reason,
        )
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        emp_code = validated_data.pop('employee_code', None)
        dept = validated_data.pop('department_id', None)
        branch = validated_data.pop('branch_id', None)
        designation_ref = validated_data.pop('designation_id', None)
        employment_status = validated_data.pop('employment_status', None)
        exit_date = validated_data.pop('exit_date', None)
        exit_reason = validated_data.pop('exit_reason', None)
        manager = validated_data.pop('manager_id', None)
        designation = validated_data.pop('designation', None)
        joining_date = validated_data.pop('joining_date', None)
        phone = validated_data.pop('phone_number', None)
        emergency_contact = validated_data.pop('emergency_contact', None)
        blood_group = validated_data.pop('blood_group', None)
        avatar = validated_data.pop('avatar', None)

        if password:
            instance.set_password(password)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        profile, _ = EmployeeProfile.objects.get_or_create(
            user=instance,
            defaults={'employee_code': f"EMP-{instance.id:04d}"}
        )
        if emp_code:
            profile.employee_code = emp_code
        if dept is not None or 'department_id' in self.initial_data:
            profile.department = dept
        if branch is not None or 'branch_id' in self.initial_data:
            profile.branch = branch
        if designation_ref is not None or 'designation_id' in self.initial_data:
            profile.designation_ref = designation_ref
        if manager is not None or 'manager_id' in self.initial_data:
            profile.manager = manager
        if designation is not None:
            profile.designation = designation
        if joining_date is not None:
            profile.joining_date = joining_date
        if phone is not None:
            profile.phone_number = phone
        if emergency_contact is not None:
            profile.emergency_contact = emergency_contact
        if blood_group is not None:
            profile.blood_group = blood_group
        if avatar is not None:
            profile.avatar = avatar
        if employment_status is not None:
            profile.employment_status = employment_status
        if exit_date is not None or 'exit_date' in self.initial_data:
            profile.exit_date = exit_date
        if exit_reason is not None:
            profile.exit_reason = exit_reason
        profile.save()
        return instance
