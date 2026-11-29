from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ('attendance', '0001_initial'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Shift',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=100, unique=True, verbose_name='name')),
                ('code', models.CharField(max_length=30, unique=True, verbose_name='code')),
                ('start_time', models.TimeField(verbose_name='start time')),
                ('end_time', models.TimeField(verbose_name='end time')),
                ('break_duration_minutes', models.PositiveSmallIntegerField(default=0, verbose_name='break duration (minutes)')),
                ('grace_period_minutes', models.PositiveSmallIntegerField(default=0, verbose_name='grace period (minutes)')),
                ('is_overnight', models.BooleanField(default=False, verbose_name='overnight shift')),
                ('is_active', models.BooleanField(default=True, verbose_name='is active')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'ordering': ['name']},
        ),
        migrations.CreateModel(
            name='WorkSchedule',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=120, unique=True, verbose_name='name')),
                ('code', models.CharField(max_length=30, unique=True, verbose_name='code')),
                ('working_days', models.JSONField(default=list, verbose_name='working days')),
                ('is_active', models.BooleanField(default=True, verbose_name='is active')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('shift', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='work_schedules', to='attendance.shift')),
            ],
            options={'ordering': ['name']},
        ),
        migrations.CreateModel(
            name='EmployeeScheduleAssignment',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('effective_from', models.DateField(db_index=True, verbose_name='effective from')),
                ('effective_to', models.DateField(blank=True, db_index=True, null=True, verbose_name='effective to')),
                ('notes', models.TextField(blank=True, verbose_name='notes')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('assigned_by', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='created_schedule_assignments', to=settings.AUTH_USER_MODEL, verbose_name='assigned by')),
                ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='schedule_assignments', to=settings.AUTH_USER_MODEL, verbose_name='employee')),
                ('work_schedule', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='employee_assignments', to='attendance.workschedule', verbose_name='work schedule')),
            ],
            options={
                'ordering': ['-effective_from', '-created_at'],
                'indexes': [models.Index(fields=['employee', '-effective_from'], name='att_sched_emp_effective_idx')],
                'constraints': [models.CheckConstraint(condition=models.Q(('effective_to__isnull', True)) | models.Q(('effective_to__gte', models.F('effective_from'))), name='schedule_assignment_valid_date_range')],
            },
        ),
    ]
