
from django.db.models import Count, Q
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

from games.models import GameResult


class LeaderboardView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        game_name = request.query_params.get("game", "all")

        valid_games = [
            "TicTac Arena",
            "Snake Rush",
            "Memory Match",
            "Quiz Battle",
            "Speed Racer",
            "Robot Arena",
            "Galaxy Defender",
        ]

        results = GameResult.objects.all()

        # Filter by selected game
        if game_name != "all":

            if game_name not in valid_games:
                return Response(
                    {"error": "Invalid game filter"},
                    status=400
                )

            results = results.filter(game_name=game_name)

        # Calculate player rankings
        rankings = (
            results.values("user_id", "user__username")
            .annotate(
                total_games=Count("id"),
                total_wins=Count(
                    "id",
                    filter=Q(result="WIN")
                ),
                total_losses=Count(
                    "id",
                    filter=Q(result="LOSS")
                ),
                total_draws=Count(
                    "id",
                    filter=Q(result="DRAW")
                ),
            )
            .order_by(
                "-total_wins",
                "-total_games",
                "user__username"
            )
        )

        players = []
        my_rank = None

        for position, player in enumerate(rankings, start=1):

            total_games = player["total_games"]
            total_wins = player["total_wins"]

            win_rate = (
                round((total_wins / total_games) * 100, 1)
                if total_games > 0
                else 0
            )

            player_data = {
                "rank": position,
                "user_id": player["user_id"],
                "username": player["user__username"],
                "total_games": total_games,
                "total_wins": total_wins,
                "total_losses": player["total_losses"],
                "total_draws": player["total_draws"],
                "win_rate": win_rate,
            }

            if (
                request.user.is_authenticated
                and player["user_id"] == request.user.id
            ):
                my_rank = player_data

            if position <= 100:
                players.append(player_data)

        return Response({
            "game": game_name,
            "total_players": len(rankings),
            "my_rank": my_rank,
            "players": players,
        })
