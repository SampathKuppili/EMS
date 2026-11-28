from django.db.models import Count, Q
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from accounts.permissions import IsAdminOrHR
from .models import Department, EmployeeProfile, Holiday
from .serializers import (
    DepartmentSerializer,
    HolidaySerializer,
    EmployeeProfileSerializer,
)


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
        EmployeeProfile.objects.select_related('user', 'department', 'manager')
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
