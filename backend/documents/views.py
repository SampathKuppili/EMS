from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from django.db.models import Q

from accounts.models import User
from .models import EmployeeDocument
from .serializers import EmployeeDocumentSerializer


class EmployeeDocumentViewSet(viewsets.ModelViewSet):
    """
    CRUD API for Employee Documents.
    - Admin: Full visibility across all staff documents.
    - HR: Can view, upload, and manage documents for employees/interns/managers.
    - Employee: Can strictly view and upload their own personal documents.
    """
    serializer_class = EmployeeDocumentSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['category', 'employee']
    search_fields = ['title', 'notes', 'employee__first_name', 'employee__last_name', 'employee__email']

    def get_queryset(self):
        user = self.request.user
        qs = EmployeeDocument.objects.select_related('employee', 'uploaded_by').all()

        if user.role == User.Role.ADMIN or user.is_superuser:
            return qs

        if user.role == User.Role.HR_MANAGER or user.is_staff:
            # HR can view documents for all non-admin employees (or all staff)
            return qs.filter(~Q(employee__role=User.Role.ADMIN))

        # Regular employees & managers view strictly their own documents
        return qs.filter(employee=user)

    def perform_create(self, serializer):
        user = self.request.user
        target_employee = serializer.validated_data.get('employee')

        # If not Admin or HR, users can ONLY submit documents for themselves
        if user.role not in [User.Role.ADMIN, User.Role.HR_MANAGER] and not user.is_superuser:
            if target_employee and target_employee.id != user.id:
                raise PermissionDenied("You do not have permission to submit documents for other employees.")
            serializer.save(employee=user, uploaded_by=user)
        else:
            serializer.save(uploaded_by=user)

    def perform_destroy(self, instance):
        user = self.request.user
        if user.role == User.Role.ADMIN or user.is_superuser:
            instance.delete()
        elif user.role == User.Role.HR_MANAGER and instance.employee.role != User.Role.ADMIN:
            instance.delete()
        elif instance.uploaded_by_id == user.id and instance.employee_id == user.id:
            instance.delete()
        else:
            raise PermissionDenied("You do not have permission to delete this document.")

    @action(detail=False, methods=['post'], url_path='request-update')
    def request_document_update(self, request):
        """Allows HR or Admin to dispatch document submission requests to employees."""
        user = request.user
        if user.role not in [User.Role.ADMIN, User.Role.HR_MANAGER] and not user.is_superuser:
            raise PermissionDenied("Only Admin or HR can request document updates.")

        employee_id = request.data.get('employee_id')
        title = request.data.get('title', 'Document Verification & Update')
        category = request.data.get('category', 'ID_PROOF')
        notes = request.data.get('notes', 'Please upload or update your records with this document.')
        due_date = request.data.get('due_date', '')

        try:
            target_employee = User.objects.get(id=employee_id)
        except User.DoesNotExist:
            return Response({'detail': 'Employee not found.'}, status=status.HTTP_404_NOT_FOUND)

        from notifications.models import Notification
        msg = f"{notes} (Category: {category})"
        if due_date:
            msg += f" — Due by: {due_date}"

        notif = Notification.objects.create(
            recipient=target_employee,
            title=f"Document Update Requested: {title}",
            message=msg,
            link="/documents",
        )
        return Response({
            'detail': f"Document request successfully sent to {target_employee.full_name}.",
            'notification_id': notif.id,
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='my-requests')
    def my_document_requests(self, request):
        """Returns document-related notifications and pending action requests for current user."""
        user = request.user
        from notifications.models import Notification
        reqs = Notification.objects.filter(
            recipient=user,
            title__icontains='Document'
        ).order_by('-created_at')[:10]

        data = [
            {
                'id': n.id,
                'title': n.title,
                'message': n.message,
                'link': n.link or '/documents',
                'is_read': n.is_read,
                'created_at': n.created_at,
            }
            for n in reqs
        ]
        return Response(data, status=status.HTTP_200_OK)
