from django.db.models import Count, Q
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from accounts.permissions import IsAdminOrHR
from .models import Branch, Department, Designation, EmployeeLifecycleEvent, EmployeeProfile, Holiday
from .serializers import (
    DepartmentSerializer,
    HolidaySerializer,
    EmployeeProfileSerializer,
    BranchSerializer,
    DesignationSerializer,
    EmployeeLifecycleEventSerializer,
)


class ReferenceDataViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminOrHR]

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        return [IsAdminOrHR()]


class BranchViewSet(ReferenceDataViewSet):
    queryset = Branch.objects.all()
    serializer_class = BranchSerializer
    filterset_fields = ['is_active', 'city', 'country']
    search_fields = ['name', 'code', 'city', 'address']


class DesignationViewSet(ReferenceDataViewSet):
    queryset = Designation.objects.all()
    serializer_class = DesignationSerializer
    filterset_fields = ['is_active', 'level']
    search_fields = ['name', 'code', 'description']


class EmployeeLifecycleEventViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = EmployeeLifecycleEventSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['employee', 'event_type', 'effective_date']
    search_fields = ['summary', 'employee__email', 'employee__first_name', 'employee__last_name']

    def get_queryset(self):
        user = self.request.user
        qs = EmployeeLifecycleEvent.objects.select_related('employee', 'recorded_by').all()
        if user.is_admin_or_hr:
            return qs
        return qs.filter(employee=user)


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.annotate(
        employee_count=Count('employees', filter=Q(employees__user__is_active=True))
    ).all()
    serializer_class = DepartmentSerializer
    filterset_fields = ['name', 'is_active']
    search_fields = ['name', 'description']

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        return [IsAdminOrHR()]

    @action(detail=True, methods=['post'], permission_classes=[IsAdminOrHR], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        dept = self.get_object()
        dept.is_active = not dept.is_active
        dept.save(update_fields=['is_active'])
        return Response(DepartmentSerializer(dept).data, status=status.HTTP_200_OK)


class HolidayViewSet(viewsets.ModelViewSet):
    queryset = Holiday.objects.all().order_by('date')
    serializer_class = HolidaySerializer
    filterset_fields = ['date', 'is_active']
    search_fields = ['name', 'description']

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        return [IsAdminOrHR()]

    @action(detail=True, methods=['post'], permission_classes=[IsAdminOrHR], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        hol = self.get_object()
        hol.is_active = not hol.is_active
        hol.save(update_fields=['is_active'])
        return Response(HolidaySerializer(hol).data, status=status.HTTP_200_OK)


class EmployeeProfileViewSet(viewsets.ModelViewSet):
    queryset = (
        EmployeeProfile.objects.select_related('user', 'department', 'branch', 'designation_ref', 'manager')
        .all()
        .order_by('employee_code')
    )
    serializer_class = EmployeeProfileSerializer
    filterset_fields = ['department', 'manager']
    search_fields = ['employee_code', 'user__first_name', 'user__last_name', 'user__email']

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        return [IsAdminOrHR()]
