
from rest_framework import serializers
from .models import GameResult


class GameResultSerializer(serializers.ModelSerializer):

    class Meta:
        model = GameResult
        fields = [
            "id",
            "game_name",
            "score",
            "result",
            "duration_seconds",
            "played_at",
        ]
        read_only_fields = ["id", "played_at"]
