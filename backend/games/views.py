
from rest_framework import generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import GameResult
from .serializers import GameResultSerializer


class GameResultListCreateView(generics.ListCreateAPIView):
    serializer_class = GameResultSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return GameResult.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class PlayerStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        results = GameResult.objects.filter(user=request.user)

        total_games = results.count()
        total_wins = results.filter(result="WIN").count()
        total_losses = results.filter(result="LOSS").count()
        total_draws = results.filter(result="DRAW").count()

        win_streak = 0

        # Count consecutive wins from the latest game backwards.
        for game in results.order_by("-played_at"):
            if game.result == "WIN":
                win_streak += 1
            else:
                break

        return Response({
            "total_games": total_games,
            "total_wins": total_wins,
            "total_losses": total_losses,
            "total_draws": total_draws,
            "win_streak": win_streak,
        })
