from django.urls import path, include
from rest_framework.routers import DefaultRouter
from organization.views import (
    DepartmentViewSet,
    HolidayViewSet,
    EmployeeProfileViewSet,
    BranchViewSet,
    DesignationViewSet,
    EmployeeLifecycleEventViewSet,
)

router = DefaultRouter()
router.register(r'departments', DepartmentViewSet, basename='department')
router.register(r'holidays', HolidayViewSet, basename='holiday')
router.register(r'employee-profiles', EmployeeProfileViewSet, basename='employee-profile')
router.register(r'branches', BranchViewSet, basename='branch')
router.register(r'designations', DesignationViewSet, basename='designation')
router.register(r'employee-lifecycle-events', EmployeeLifecycleEventViewSet, basename='employee-lifecycle-event')

urlpatterns = [
    path('', include(router.urls)),
]
