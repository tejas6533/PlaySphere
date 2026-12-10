
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import (
    MultiPartParser,
    FormParser,
    JSONParser
)

from .models import Profile
from .serializers import (
    RegisterSerializer,
    UserProfileSerializer
)


class RegisterView(generics.CreateAPIView):

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class ProfileView(APIView):

    permission_classes = [IsAuthenticated]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    def get(self, request):
        Profile.objects.get_or_create(user=request.user)

        serializer = UserProfileSerializer(request.user)

        return Response({
            "status": "success",
            "user": serializer.data
        })

    def patch(self, request):
        Profile.objects.get_or_create(user=request.user)

        serializer = UserProfileSerializer(
            request.user,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            "status": "success",
            "message": "Profile updated successfully.",
            "user": serializer.data
        })
