from celery.result import AsyncResult
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView


class TaskStatusView(APIView):
    """
    GET /api/v1/tasks/<task_id>/status/
    Returns the current status and result of a Celery background task.

    Response format:
    {
        "task_id": "abc123",
        "status": "PENDING" | "STARTED" | "SUCCESS" | "FAILURE" | "RETRY",
        "result": { ... }  // present when status is SUCCESS
        "error": "..."     // present when status is FAILURE
    }
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, task_id):
        result = AsyncResult(task_id)

        response_data = {
            'task_id': task_id,
            'status': result.status,
        }

        if result.successful():
            response_data['result'] = result.result
        elif result.failed():
            response_data['error'] = str(result.result)
        elif result.status == 'STARTED':
            # Include progress metadata if the task reports it
            response_data['meta'] = result.info if isinstance(result.info, dict) else {}

        return Response(response_data, status=status.HTTP_200_OK)
