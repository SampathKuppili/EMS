from datetime import date

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from organization.models import Branch, Designation, EmployeeLifecycleEvent, EmployeeProfile


class Stage1FoundationAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.hr = User.objects.create_user(
            email='hr@example.com', password='pass12345',
            first_name='HR', role=User.Role.HR_MANAGER, is_staff=True,
        )
        self.employee = User.objects.create_user(
            email='employee@example.com', password='pass12345',
            first_name='Employee', role=User.Role.EMPLOYEE,
        )
        EmployeeProfile.objects.create(user=self.employee, employee_code='EMP-0001')
        self.client.force_authenticate(self.hr)

    def test_hr_can_create_reference_data_and_onboard_with_references(self):
        branch = Branch.objects.create(name='Bengaluru', code='BLR')
        designation = Designation.objects.create(name='Engineer', code='ENG')

        response = self.client.post('/api/v1/users/', {
            'email': 'new@example.com', 'password': 'pass12345',
            'first_name': 'New', 'last_name': 'Hire', 'role': 'EMPLOYEE',
            'branch_id': branch.id, 'designation_id': designation.id,
            'employment_status': 'ACTIVE',
        }, format='json')

        self.assertEqual(response.status_code, 201)
        profile = EmployeeProfile.objects.get(user__email='new@example.com')
        self.assertEqual(profile.branch, branch)
        self.assertEqual(profile.designation_ref, designation)
        self.assertEqual(profile.employment_status, EmployeeProfile.EmploymentStatus.ACTIVE)

    def test_lifecycle_history_is_employee_scoped_for_non_hr_users(self):
        event = EmployeeLifecycleEvent.objects.create(
            employee=self.employee, recorded_by=self.hr,
            event_type=EmployeeLifecycleEvent.EventType.JOINED,
            effective_date=date(2026, 1, 2), summary='Joined the company',
        )
        response = self.client.get(f'/api/v1/users/{self.employee.id}/lifecycle/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()[0]['id'], event.id)

        self.client.force_authenticate(self.employee)
        response = self.client.get('/api/v1/employee-lifecycle-events/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()['results']), 1)
        self.assertEqual(response.json()['results'][0]['employee'], self.employee.id)

    def test_deactivation_updates_employment_state_and_records_event(self):
        response = self.client.post(f'/api/v1/users/{self.employee.id}/toggle-active/')
        self.assertEqual(response.status_code, 200)
        self.employee.refresh_from_db()
        self.employee.profile.refresh_from_db()
        self.assertFalse(self.employee.is_active)
        self.assertEqual(self.employee.profile.employment_status, EmployeeProfile.EmploymentStatus.EXITED)
        self.assertTrue(EmployeeLifecycleEvent.objects.filter(employee=self.employee).exists())
