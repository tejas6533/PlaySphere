from django.contrib import admin

# Register your models here.

from django.contrib import admin
from .models import GameResult


@admin.register(GameResult)
class GameResultAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "game_name",
        "score",
        "result",
        "duration_seconds",
        "played_at",
    )

    list_filter = ("game_name", "result", "played_at")
    search_fields = ("user__username", "game_name")
