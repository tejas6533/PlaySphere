
from django.urls import path
from .views import GameResultListCreateView, PlayerStatsView

urlpatterns = [
    path("results/", GameResultListCreateView.as_view(), name="game-results"),
    path("stats/", PlayerStatsView.as_view(), name="player-stats"),
]
