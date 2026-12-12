
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Gamepad2,
  Trophy,
  Users,
  LogOut,
  Home,
  History,
  Settings,
  Search,
  Bell,
  Play,
  Target,
  Flame,
  Clock,
  RefreshCw,
} from "lucide-react";

import { getProfile, logoutUser } from "../api/auth";

import {
  getGameHistory,
  getPlayerStats,
} from "../api/games";

import type { User } from "../types/auth";

import type {
  GameResult,
  PlayerStats,
} from "../api/games";

const games = [
  {
    id: 1,
    name: "TicTac Arena",
    category: "Strategy",
    description: "Challenge your friends or play against AI.",
    icon: "⭕",
    players: "2 Players",
    color: "game-purple",
    available: true,
  },
  {
    id: 2,
    name: "Snake Rush",
    category: "Arcade",
    description: "Grow your snake and beat your high score.",
    icon: "🐍",
    players: "Single Player",
    color: "game-green",
    available: true,
  },
  {
    id: 3,
    name: "Memory Match",
    category: "Puzzle",
    description: "Test your memory by matching hidden cards.",
    icon: "🧠",
    players: "Single Player",
    color: "game-orange",
    available: true,
  },
  {
    id: 4,
    name: "Quiz Battle",
    category: "Trivia",
    description: "Answer questions and compete with others.",
    icon: "⚡",
    players: "Single Player",
    color: "game-blue",
    available: true,
  },
  {
    id: 5,
    name: "Speed Racer",
    category: "Racing",
    description: "Dodge traffic, race at high speed and beat your record.",
    icon: "🏎️",
    players: "Single Player",
    color: "game-purple",
    available: true,
  },
  {
    id: 6,
    name: "Robot Arena",
    category: "Action",
    description: "Battle enemy robots, survive waves and set a new high score.",
    icon: "🤖",
    players: "Single Player",
    color: "game-blue",
    available: true,
  },
  {
    id: 7,
    name: "Galaxy Defender",
    category: "Space Shooter",
    description: "Defend the galaxy, destroy enemy spaceships and survive waves.",
    icon: "🚀",
    players: "Single Player",
    color: "game-purple",
    available: true,
  },
];

const initialStats: PlayerStats = {
  total_games: 0,
  total_wins: 0,
  total_losses: 0,
  total_draws: 0,
  win_streak: 0,
};

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds}s`;
  }

  return `${minutes}m ${remainingSeconds}s`;
}

function formatDate(date: string): string {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getGameIcon(gameName: string): string {
  switch (gameName) {
    case "TicTac Arena":
      return "⭕";
    case "Snake Rush":
      return "🐍";
    case "Memory Match":
      return "🧠";
    case "Quiz Battle":
      return "⚡";
    case "Speed Racer":
      return "🏎️";
    case "Robot Arena":
      return "🤖";
    case "Galaxy Defender":
      return "🚀";
    default:
      return "🎮";
  }
}

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<GameResult[]>([]);
  const [stats, setStats] = useState<PlayerStats>(initialStats);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const loadGameData = async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const [historyData, statsData] = await Promise.all([
        getGameHistory(),
        getPlayerStats(),
      ]);

      setHistory(historyData);
      setStats(statsData);
    } catch (error) {
      console.error("Failed to load game history:", error);

      setHistoryError(
        "Unable to load game history. Please try again."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        const profile = await getProfile();

        if (cancelled) return;

        setUser(profile);

        try {
          const [historyData, statsData] = await Promise.all([
            getGameHistory(),
            getPlayerStats(),
          ]);

          if (!cancelled) {
            setHistory(historyData);
            setStats(statsData);
          }
        } catch (error) {
          console.error("Failed to load game data:", error);

          if (!cancelled) {
            setHistoryError(
              "Unable to load game history. Please try again."
            );
          }
        }
      } catch {
        if (!cancelled) {
          logoutUser();
          navigate("/login");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setHistoryLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  const handlePlayGame = (gameName: string) => {
    if (gameName === "TicTac Arena") {
      navigate("/games/tictac");
    } else if (gameName === "Snake Rush") {
      navigate("/games/snake");
    } else if (gameName === "Memory Match") {
      navigate("/games/memory");
    } else if (gameName === "Quiz Battle") {
      navigate("/games/quiz");
    } else if (gameName === "Speed Racer") {
      navigate("/games/racing");
    } else if (gameName === "Robot Arena") {
      navigate("/games/arena");
    } else if (gameName === "Galaxy Defender") {
      navigate("/games/galaxy-defender");
    } else {
      alert(`${gameName} will be available soon!`);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        Loading PlaySphere...
      </div>
    );
  }

  const avatarUrl = user?.avatar
    ? user.avatar.startsWith("http")
      ? user.avatar
      : `http://127.0.0.1:8000${user.avatar}`
    : "";

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Gamepad2 size={30} />
          <span>PlaySphere</span>
        </div>

        <p className="sidebar-label">MENU</p>

        <nav className="sidebar-nav">
          <a href="#overview" className="active">
            <Home size={19} />
            Dashboard
          </a>

          <a href="#games">
            <Gamepad2 size={19} />
            All Games
          </a>

          <a href="#activity">
            <History size={19} />
            Game History
          </a>

          <button
            type="button"
            className="sidebar-link"
            onClick={() => navigate("/leaderboard")}
          >
            <Trophy size={19} />
            <span>Leaderboard</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-link"
            onClick={() => navigate("/settings")}
          >
            <Settings size={19} />
            <span>Profile & Settings</span>
          </button>

          <button
            type="button"
            className="sidebar-link"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Dashboard */}
      <main className="dashboard-main">
        {/* Header */}
        <header className="dashboard-header">
          <div>
            <h2>Dashboard</h2>
            <p>Welcome back to your gaming space!</p>
          </div>

          <div className="header-actions">
            <button
              className="icon-button"
              aria-label="Search"
              type="button"
            >
              <Search size={20} />
            </button>

            <button
              className="icon-button"
              aria-label="Notifications"
              type="button"
            >
              <Bell size={20} />
            </button>

            <button
              type="button"
              className="profile-avatar dashboard-profile-button"
              onClick={() => navigate("/settings")}
              aria-label="Open profile settings"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="dashboard-avatar-image"
                />
              ) : (
                user?.username.charAt(0).toUpperCase() || "P"
              )}
            </button>
          </div>
        </header>

        {/* Welcome Banner */}
        <section className="welcome-banner" id="overview">
          <div>
            <span className="welcome-tag">
              YOUR GAMING JOURNEY
            </span>

            <h1>
              Hey, {user?.username || "Player"}!
              <br />
              <span>Ready to Play?</span>
            </h1>

            <p>
              Explore exciting games, challenge yourself
              and create your own winning moments.
            </p>

            <a href="#games" className="welcome-button">
              Explore Games <Play size={17} />
            </a>
          </div>

          <div className="welcome-graphic">
            🎮
          </div>
        </section>

        {/* Statistics */}
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple">
              <Gamepad2 size={23} />
            </div>

            <p>Available Games</p>
            <h2>{games.length.toString().padStart(2, "0")}</h2>
            <span>Games in library</span>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue">
              <Target size={23} />
            </div>

            <p>Games Played</p>
            <h2>
              {stats.total_games.toString().padStart(2, "0")}
            </h2>
            <span>Total completed games</span>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">
              <Trophy size={23} />
            </div>

            <p>Total Wins</p>
            <h2>
              {stats.total_wins.toString().padStart(2, "0")}
            </h2>
            <span>Your victories</span>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <Flame size={23} />
            </div>

            <p>Win Streak</p>
            <h2>
              {stats.win_streak.toString().padStart(2, "0")}
            </h2>
            <span>Consecutive wins</span>
          </div>
        </section>

        {/* Featured Games */}
        <section className="games-section" id="games">
          <div className="section-heading">
            <div>
              <span>DISCOVER</span>
              <h2>Featured Games</h2>
            </div>

            <p>Choose your next challenge</p>
          </div>

          <div className="games-grid">
            {games.map((game) => (
              <div className="game-card" key={game.id}>
                <div className={`game-art ${game.color}`}>
                  <span>{game.icon}</span>

                  <span className="game-category">
                    {game.category}
                  </span>
                </div>

                <div className="game-info">
                  <h3>{game.name}</h3>

                  <p>{game.description}</p>

                  <div className="game-card-footer">
                    <span>
                      <Users size={15} />
                      {game.players}
                    </span>

                    <button
                      onClick={() => handlePlayGame(game.name)}
                      disabled={!game.available}
                      className={
                        !game.available ? "game-coming-soon" : ""
                      }
                      type="button"
                    >
                      {game.available ? "Play" : "Coming Soon"}

                      {game.available && <Play size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Game History */}
        <section className="activity-section" id="activity">
          <div className="section-heading">
            <div>
              <span>YOUR PROGRESS</span>
              <h2>Game History</h2>
            </div>

            <button
              className="history-refresh-button"
              onClick={loadGameData}
              disabled={historyLoading}
              type="button"
            >
              <RefreshCw
                size={16}
                className={historyLoading ? "history-spinning" : ""}
              />
              Refresh
            </button>
          </div>

          {historyLoading ? (
            <div className="activity-empty">
              <p>Loading game history...</p>
            </div>
          ) : historyError ? (
            <div className="activity-empty">
              <History size={32} />
              <p>{historyError}</p>

              <button
                onClick={loadGameData}
                type="button"
              >
                Try Again
              </button>
            </div>
          ) : history.length === 0 ? (
            <div className="activity-empty">
              <History size={32} />
              <p>No games played yet</p>

              <span>
                Complete a game to see your history here.
              </span>
            </div>
          ) : (
            <div className="history-list">
              {history.map((game) => (
                <div className="history-item" key={game.id}>
                  <div className="history-game-icon">
                    {getGameIcon(game.game_name)}
                  </div>

                  <div className="history-game-details">
                    <h3>{game.game_name}</h3>

                    <span>
                      {formatDate(game.played_at)}
                    </span>
                  </div>

                  <div className="history-score">
                    <strong>{game.score}</strong>
                    <span>Score</span>
                  </div>

                  <div className="history-duration">
                    <Clock size={15} />
                    {formatDuration(game.duration_seconds)}
                  </div>

                  <span
                    className={`history-result ${game.result.toLowerCase()}`}
                  >
                    {game.result}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="dashboard-footer">
          © 2026 PlaySphere. Play. Compete. Win.
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
