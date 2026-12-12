
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Trophy,
  Crown,
  Medal,
  Gamepad2,
  RefreshCw,
  Target,
  Users,
  TrendingUp,
  Award,
} from "lucide-react";

import { getLeaderboard } from "../api/leaderboard";

import type {
  LeaderboardGame,
  LeaderboardPlayer,
  LeaderboardResponse,
} from "../api/leaderboard";

import "./Leaderboard.css";

const gameOptions: {
  label: string;
  value: LeaderboardGame;
}[] = [
  { label: "Overall", value: "all" },
  { label: "TicTac Arena", value: "TicTac Arena" },
  { label: "Snake Rush", value: "Snake Rush" },
  { label: "Memory Match", value: "Memory Match" },
  { label: "Quiz Battle", value: "Quiz Battle" },
  { label: "Speed Racer", value: "Speed Racer" },
  { label: "Robot Arena", value: "Robot Arena" },
  { label: "Galaxy Defender", value: "Galaxy Defender" },
];

const emptyLeaderboard: LeaderboardResponse = {
  game: "all",
  total_players: 0,
  my_rank: null,
  players: [],
};

function getInitial(username: string): string {
  return username.charAt(0).toUpperCase();
}

function getRankIcon(rank: number) {
  if (rank === 1) return <Crown size={20} />;
  if (rank === 2) return <Medal size={20} />;
  if (rank === 3) return <Award size={20} />;

  return <span className="rank-number">{rank}</span>;
}

function Leaderboard() {
  const navigate = useNavigate();

  const [selectedGame, setSelectedGame] =
    useState<LeaderboardGame>("all");

  const [data, setData] =
    useState<LeaderboardResponse>(emptyLeaderboard);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  // Fetch leaderboard data
  useEffect(() => {
    let cancelled = false;

    const fetchLeaderboard = async () => {
      try {
        const response = await getLeaderboard(selectedGame);

        if (!cancelled) {
          setData(response);
          setError("");
        }
      } catch (err) {
        console.error("Failed to load leaderboard:", err);

        if (!cancelled) {
          setError(
            "Unable to load leaderboard. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchLeaderboard();

    return () => {
      cancelled = true;
    };
  }, [selectedGame, refreshCount]);

  // Manual refresh
  const handleRefresh = () => {
    setLoading(true);
    setRefreshCount((previous) => previous + 1);
  };

  // Change game filter
  const handleGameChange = (game: LeaderboardGame) => {
    if (game === selectedGame) return;

    setLoading(true);
    setSelectedGame(game);
  };

  // Top three players
  const topThree = data.players
    .filter((player) => player.rank <= 3)
    .sort((a, b) => a.rank - b.rank);

  // Podium order: second, first, third
  const podiumOrder = [
    topThree.find((player) => player.rank === 2),
    topThree.find((player) => player.rank === 1),
    topThree.find((player) => player.rank === 3),
  ].filter(
    (player): player is LeaderboardPlayer =>
      player !== undefined
  );

  return (
    <div className="leaderboard-page">
      <div className="leaderboard-container">

        {/* Header */}
        <header className="leaderboard-header">
          <button
            className="leaderboard-back"
            onClick={() => navigate("/dashboard")}
            type="button"
          >
            <ArrowLeft size={19} />
            Dashboard
          </button>

          <div className="leaderboard-brand">
            <Gamepad2 size={25} />
            <span>PlaySphere</span>
          </div>
        </header>

        {/* Heading */}
        <section className="leaderboard-heading">
          <div className="leaderboard-heading-icon">
            <Trophy size={32} />
          </div>

          <span className="leaderboard-eyebrow">
            GLOBAL COMPETITION
          </span>

          <h1>Leaderboard</h1>

          <p>
            Compete with players, earn victories, and climb the rankings.
          </p>
        </section>

        {/* Personal Ranking */}
        <section className="my-ranking-card">
          <div className="my-ranking-icon">
            <Target size={24} />
          </div>

          <div className="my-ranking-details">
            <span>YOUR CURRENT RANK</span>

            <strong>
              {data.my_rank
                ? `#${data.my_rank.rank}`
                : "--"}
            </strong>

            <p>
              {data.my_rank
                ? `${data.my_rank.total_wins} wins · ${data.my_rank.total_games} games played`
                : "Play and complete games to join the rankings."}
            </p>
          </div>

          <div className="my-ranking-badge">
            <TrendingUp size={20} />
            <span>Keep Playing</span>
          </div>
        </section>

        {/* Statistics */}
        <section className="leaderboard-stats">
          <div className="leaderboard-stat-card">
            <div className="leaderboard-stat-icon purple">
              <Users size={21} />
            </div>

            <div>
              <span>TOTAL PLAYERS</span>
              <strong>{data.total_players}</strong>
            </div>
          </div>

          <div className="leaderboard-stat-card">
            <div className="leaderboard-stat-icon orange">
              <Trophy size={21} />
            </div>

            <div>
              <span>YOUR WINS</span>
              <strong>
                {data.my_rank?.total_wins ?? 0}
              </strong>
            </div>
          </div>

          <div className="leaderboard-stat-card">
            <div className="leaderboard-stat-icon green">
              <TrendingUp size={21} />
            </div>

            <div>
              <span>YOUR WIN RATE</span>
              <strong>
                {data.my_rank?.win_rate ?? 0}%
              </strong>
            </div>
          </div>
        </section>

        {/* Game Filters */}
        <section className="leaderboard-filter-section">
          <div>
            <span className="leaderboard-section-label">
              RANKINGS
            </span>

            <h2>Top Players</h2>
          </div>

          <div className="leaderboard-filters">
            {gameOptions.map((option) => (
              <button
                key={option.value}
                className={
                  selectedGame === option.value
                    ? "active"
                    : ""
                }
                onClick={() =>
                  handleGameChange(option.value)
                }
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        {/* Loading */}
        {loading && (
          <div className="leaderboard-message">
            <RefreshCw
              size={24}
              className="leaderboard-spinning"
            />
            <p>Loading player rankings...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="leaderboard-message leaderboard-error">
            <Trophy size={28} />
            <p>{error}</p>

            <button onClick={handleRefresh} type="button">
              Try Again
            </button>
          </div>
        )}

        {/* Leaderboard Content */}
        {!loading && !error && (
          <>
            {/* Top Three */}
            {topThree.length > 0 && (
              <section className="podium-section">
                <div className="podium-heading">
                  <Crown size={22} />
                  <h2>Champions</h2>
                </div>

                <div className="podium-grid">
                  {podiumOrder.map((player) => (
                    <div
                      key={player.user_id}
                      className={`podium-card podium-rank-${player.rank}`}
                    >
                      <div className="podium-medal">
                        {getRankIcon(player.rank)}
                      </div>

                      <div className="podium-avatar">
                        {getInitial(player.username)}
                      </div>

                      <h3>{player.username}</h3>

                      <span className="podium-wins">
                        {player.total_wins} Wins
                      </span>

                      <div className="podium-base">
                        <strong>{player.rank}</strong>

                        <span>
                          {player.rank === 1
                            ? "CHAMPION"
                            : player.rank === 2
                              ? "SECOND"
                              : "THIRD"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Ranking Table */}
            <section className="ranking-table-section">
              <div className="ranking-table-heading">
                <div>
                  <span className="leaderboard-section-label">
                    PLAYER STATISTICS
                  </span>

                  <h2>Global Rankings</h2>
                </div>

                <button
                  className="leaderboard-refresh"
                  onClick={handleRefresh}
                  disabled={loading}
                  type="button"
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>

              {data.players.length === 0 ? (
                <div className="leaderboard-empty">
                  <Trophy size={38} />

                  <h3>No rankings yet</h3>

                  <p>
                    Complete a game and earn wins to appear here.
                  </p>
                </div>
              ) : (
                <div className="ranking-table-wrapper">
                  <table className="ranking-table">
                    <thead>
                      <tr>
                        <th>RANK</th>
                        <th>PLAYER</th>
                        <th>GAMES</th>
                        <th>WINS</th>
                        <th>LOSSES</th>
                        <th>DRAWS</th>
                        <th>WIN RATE</th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.players.map((player) => {
                        const isCurrentPlayer =
                          data.my_rank?.user_id === player.user_id;

                        return (
                          <tr
                            key={player.user_id}
                            className={
                              isCurrentPlayer
                                ? "current-player"
                                : ""
                            }
                          >
                            <td>
                              <div
                                className={`table-rank rank-${player.rank}`}
                              >
                                {getRankIcon(player.rank)}
                              </div>
                            </td>

                            <td>
                              <div className="ranking-player">
                                <div className="ranking-player-avatar">
                                  {getInitial(player.username)}
                                </div>

                                <div>
                                  <strong>
                                    {player.username}
                                  </strong>

                                  {isCurrentPlayer && (
                                    <span className="you-label">
                                      YOU
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td>{player.total_games}</td>

                            <td className="win-cell">
                              {player.total_wins}
                            </td>

                            <td>{player.total_losses}</td>

                            <td>{player.total_draws}</td>

                            <td>
                              <div className="win-rate-cell">
                                <span>
                                  {player.win_rate}%
                                </span>

                                <div className="win-rate-track">
                                  <div
                                    className="win-rate-fill"
                                    style={{
                                      width: `${player.win_rate}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="leaderboard-note">
                Showing up to 100 ranked players. Rankings are based
                on wins, then games played.
              </p>
            </section>
          </>
        )}

        {/* Footer */}
        <footer className="leaderboard-footer">
          © 2026 PlaySphere. Play. Compete. Win.
        </footer>

      </div>
    </div>
  );
}

export default Leaderboard;
