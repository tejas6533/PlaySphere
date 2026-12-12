
from django.conf import settings
from django.db import models


class GameResult(models.Model):

    RESULT_CHOICES = [
        ("WIN", "Win"),
        ("LOSS", "Loss"),
        ("DRAW", "Draw"),
    ]

    GAME_CHOICES = [
        ("TicTac Arena", "TicTac Arena"),
        ("Snake Rush", "Snake Rush"),
        ("Memory Match", "Memory Match"),
        ("Quiz Battle", "Quiz Battle"),
        ("Speed Racer", "Speed Racer"),
        ("Robot Arena", "Robot Arena"),
        ("Galaxy Defender", "Galaxy Defender"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="game_results"
    )

    game_name = models.CharField(
        max_length=100,
        choices=GAME_CHOICES
    )

    score = models.PositiveIntegerField(default=0)

    result = models.CharField(
        max_length=10,
        choices=RESULT_CHOICES
    )

    duration_seconds = models.PositiveIntegerField(default=0)

    played_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-played_at"]

    def __str__(self):
        return f"{self.user.username} - {self.game_name} - {self.result}"
