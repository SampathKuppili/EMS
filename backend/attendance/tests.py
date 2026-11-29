from datetime import date, time

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from attendance.models import AttendanceRecord, EmployeeScheduleAssignment, Shift, WorkSchedule
from attendance.services import auto_classify_absences_for_date, get_effective_schedule, is_scheduled_workday
from organization.models import EmployeeProfile


class Stage2ScheduleTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.hr = User.objects.create_user(
            email='hr-stage2@example.com', password='pass12345',
            role=User.Role.HR_MANAGER, is_staff=True,
        )
        self.employee = User.objects.create_user(
            email='employee-stage2@example.com', password='pass12345',
            role=User.Role.EMPLOYEE,
        )
        EmployeeProfile.objects.create(user=self.employee, employee_code='STAGE2-001')
        self.shift = Shift.objects.create(
            name='Standard Day', code='STD', start_time=time(9), end_time=time(18),
            break_duration_minutes=60, grace_period_minutes=15,
        )
        self.schedule = WorkSchedule.objects.create(
            name='Sunday Support', code='SUN', shift=self.shift, working_days=[6],
        )
        self.client.force_authenticate(self.hr)

    def test_hr_can_create_schedule_assignment_and_resolver_uses_effective_dates(self):
        response = self.client.post('/api/v1/attendance/schedule-assignments/', {
            'employee': self.employee.id,
            'work_schedule': self.schedule.id,
            'effective_from': '2026-01-01',
            'effective_to': '2026-03-31',
            'notes': 'Weekend support rotation',
        }, format='json')

        self.assertEqual(response.status_code, 201)
        assignment = EmployeeScheduleAssignment.objects.get(employee=self.employee)
        self.assertEqual(assignment.assigned_by, self.hr)
        self.assertEqual(get_effective_schedule(self.employee, date(2026, 1, 4)), assignment)
        self.assertTrue(is_scheduled_workday(self.employee, date(2026, 1, 4)))
        self.assertFalse(is_scheduled_workday(self.employee, date(2026, 1, 5)))

    def test_employee_cannot_create_schedule_assignment(self):
        self.client.force_authenticate(self.employee)
        response = self.client.post('/api/v1/attendance/schedule-assignments/', {
            'employee': self.employee.id,
            'work_schedule': self.schedule.id,
            'effective_from': '2026-01-01',
        }, format='json')
        self.assertEqual(response.status_code, 403)

    def test_auto_classification_respects_custom_working_day(self):
        sunday = date(2026, 1, 4)
        EmployeeScheduleAssignment.objects.create(
            employee=self.employee, work_schedule=self.schedule,
            effective_from=date(2026, 1, 1), assigned_by=self.hr,
        )
        created = auto_classify_absences_for_date(sunday)
        self.assertEqual(created, 2)
        self.assertEqual(
            AttendanceRecord.objects.get(employee=self.employee, date=sunday).status,
            AttendanceRecord.Status.ABSENT,
        )
