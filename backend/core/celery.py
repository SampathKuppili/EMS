"""
Celery application configuration for EMS.

Usage:
    # Start the worker:
    celery -A core worker --loglevel=info

    # Start the beat scheduler (for periodic tasks):
    celery -A core beat --loglevel=info

    # Start both together (dev only):
    celery -A core worker --beat --loglevel=info
"""
import os
from celery import Celery

# Set Django settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

app = Celery('ems')

# Load config from Django settings, using CELERY_ prefix
app.config_from_object('django.conf:settings', namespace='CELERY')

# Auto-discover tasks in all installed apps
app.autodiscover_tasks()


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    """Diagnostic task to verify Celery is working."""
    print(f'Request: {self.request!r}')
