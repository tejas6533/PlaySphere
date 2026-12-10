
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.db import connection


@api_view(["GET"])
def health_check(request):
    try:
        connection.ensure_connection()

        return Response({
            "status": "success",
            "message": "PlaySphere backend is running!",
            "database": "MySQL connected"
        })

    except Exception as error:
        return Response({
            "status": "error",
            "message": "Backend running, but database connection failed",
            "details": str(error)
        }, status=503)
