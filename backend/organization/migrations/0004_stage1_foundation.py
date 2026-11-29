from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ('organization', '0003_employeeprofile_blood_group'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Branch',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=120, unique=True, verbose_name='name')),
                ('code', models.CharField(max_length=30, unique=True, verbose_name='code')),
                ('address', models.TextField(blank=True, verbose_name='address')),
                ('city', models.CharField(blank=True, max_length=100, verbose_name='city')),
                ('country', models.CharField(default='India', max_length=100, verbose_name='country')),
                ('is_active', models.BooleanField(default=True, verbose_name='is active')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'ordering': ['name']},
        ),
        migrations.CreateModel(
            name='Designation',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=120, unique=True, verbose_name='name')),
                ('code', models.CharField(max_length=30, unique=True, verbose_name='code')),
                ('description', models.TextField(blank=True, verbose_name='description')),
                ('level', models.PositiveSmallIntegerField(default=1, verbose_name='career level')),
                ('is_active', models.BooleanField(default=True, verbose_name='is active')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'ordering': ['level', 'name']},
        ),
        migrations.AddField(
            model_name='employeeprofile', name='employment_status',
            field=models.CharField(choices=[('ACTIVE', 'Active'), ('ON_NOTICE', 'On notice'), ('ON_LEAVE', 'On leave'), ('EXITED', 'Exited'), ('SUSPENDED', 'Suspended')], db_index=True, default='ACTIVE', max_length=20, verbose_name='employment status'),
        ),
        migrations.AddField(model_name='employeeprofile', name='exit_date', field=models.DateField(blank=True, null=True, verbose_name='exit date')),
        migrations.AddField(model_name='employeeprofile', name='exit_reason', field=models.TextField(blank=True, verbose_name='exit reason')),
        migrations.AddField(model_name='employeeprofile', name='branch', field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='employees', to='organization.branch', verbose_name='branch')),
        migrations.AddField(model_name='employeeprofile', name='designation_ref', field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='employees', to='organization.designation', verbose_name='designation reference')),
        migrations.CreateModel(
            name='EmployeeLifecycleEvent',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('event_type', models.CharField(choices=[('JOINED', 'Joined'), ('TRANSFERRED', 'Transferred'), ('PROMOTED', 'Promoted'), ('STATUS_CHANGED', 'Status changed'), ('EXITED', 'Exited'), ('NOTE', 'Note')], max_length=30, verbose_name='event type')),
                ('effective_date', models.DateField(verbose_name='effective date')),
                ('summary', models.CharField(max_length=240, verbose_name='summary')),
                ('details', models.JSONField(blank=True, default=dict, verbose_name='details')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='lifecycle_events', to=settings.AUTH_USER_MODEL, verbose_name='employee')),
                ('recorded_by', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='recorded_lifecycle_events', to=settings.AUTH_USER_MODEL, verbose_name='recorded by')),
            ],
            options={'ordering': ['-effective_date', '-created_at']},
        ),
        migrations.AddIndex(model_name='employeelifecycleevent', index=models.Index(fields=['employee', '-effective_date'], name='org_emp_lifecycle_emp_date_idx')),
    ]
