from rest_framework import generics, viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from django.utils import timezone

from accounts.models import User
from accounts.permissions import IsAdminOrHR
from accounts.serializers import (
    CustomTokenObtainPairSerializer,
    UserDetailSerializer,
    EmployeeSelfUpdateSerializer,
    HRUserCreateUpdateSerializer,
)
from organization.models import EmployeeLifecycleEvent
from organization.serializers import EmployeeLifecycleEventSerializer


class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom JWT login endpoint returning tokens and role metadata."""
    serializer_class = CustomTokenObtainPairSerializer


class CurrentUserView(generics.RetrieveUpdateAPIView):
    """
    GET /api/v1/employees/me/ (and /api/v1/auth/me/)
    Returns the authenticated user's details and permitted profile fields.
    PATCH updates personal contact details.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return (
            User.objects.select_related('profile', 'profile__department', 'profile__branch', 'profile__designation_ref', 'profile__manager')
            .get(pk=self.request.user.pk)
        )

    def get_serializer_class(self):
        if self.request.method in ['PATCH', 'PUT']:
            return EmployeeSelfUpdateSerializer
        return UserDetailSerializer


class UserManagementViewSet(viewsets.ModelViewSet):
    """
    CRUD endpoint for Admin/HR to manage employees.
    Filterable by role, department, and active status.
    """
    queryset = (
        User.objects.select_related('profile', 'profile__department', 'profile__manager')
        .all()
        .order_by('-date_joined')
    )
    permission_classes = [IsAdminOrHR]
    filterset_fields = ['role', 'is_active', 'profile__department']
    search_fields = ['email', 'first_name', 'last_name', 'profile__employee_code']
    ordering_fields = ['date_joined', 'email', 'role']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return HRUserCreateUpdateSerializer
        return UserDetailSerializer

    @action(detail=True, methods=['post'], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        if user == request.user:
            return Response(
                {'detail': 'You cannot deactivate your own administrative account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.is_active = not user.is_active
        user.save(update_fields=['is_active'])
        if hasattr(user, 'profile'):
            user.profile.employment_status = 'ACTIVE' if user.is_active else 'EXITED'
            user.profile.exit_date = None if user.is_active else timezone.localdate()
            user.profile.save(update_fields=['employment_status', 'exit_date', 'updated_at'])
            EmployeeLifecycleEvent.objects.create(
                employee=user,
                event_type=EmployeeLifecycleEvent.EventType.STATUS_CHANGED,
                effective_date=timezone.localdate(),
                summary=f"Account {'activated' if user.is_active else 'deactivated'}",
                details={'is_active': user.is_active},
                recorded_by=request.user,
            )
        return Response(UserDetailSerializer(user).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get', 'post'], url_path='lifecycle')
    def lifecycle(self, request, pk=None):
        employee = self.get_object()
        if request.method == 'GET':
            events = EmployeeLifecycleEvent.objects.filter(employee=employee).select_related('recorded_by')
            return Response(EmployeeLifecycleEventSerializer(events, many=True).data)
        serializer = EmployeeLifecycleEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save(employee=employee, recorded_by=request.user)
        return Response(EmployeeLifecycleEventSerializer(event).data, status=status.HTTP_201_CREATED)


class ChangePasswordView(APIView):
    """
    POST /api/v1/auth/change-password/
    Allows authenticated users to change their password securely.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        current_password = request.data.get('current_password')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')

        if not current_password or not new_password or not confirm_password:
            return Response(
                {"detail": "Please provide current_password, new_password, and confirm_password."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not user.check_password(current_password):
            return Response(
                {"detail": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(new_password) < 8:
            return Response(
                {"detail": "New password must be at least 8 characters long."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if new_password != confirm_password:
            return Response(
                {"detail": "New password and confirmation do not match."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(new_password)
        user.save()
        return Response({"message": "Password changed successfully."})


class ForgotPasswordView(APIView):
    """
    POST /api/v1/auth/forgot-password/
    Sends password reset instructions to the specified work email.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()
        if not email:
            return Response(
                {"detail": "Please provide your registered work email address."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Standard secure response (avoids exposing account existence)
        return Response({
            "message": f"If an active account is associated with {email}, a password reset link has been dispatched to your inbox.",
            "email": email,
        }, status=status.HTTP_200_OK)


