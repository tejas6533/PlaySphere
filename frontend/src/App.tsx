
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import type { ReactNode } from "react";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Leaderboard from "./pages/Leaderboard";
import ProfileSettings from "./pages/ProfileSettings";

import TicTacArena from "./games/tictac/TicTacArena";
import SnakeRush from "./games/snake/SnakeRush";
import MemoryMatch from "./games/memory/MemoryMatch";
import QuizBattle from "./games/quiz/QuizBattle";
import SpeedRacer from "./games/racing/SpeedRacer";
import RobotArena from "./games/arena/RobotArena";
import GalaxyDefender from "./games/galaxy/GalaxyDefender";

import "./App.css";

function Home() {
  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">🎮 PlaySphere</div>

        <nav>
          <a href="#games">Games</a>
          <a href="#features">Features</a>
        </nav>

        <div className="nav-actions">
          <a href="/login" className="nav-login">
            Login
          </a>

          <a href="/register" className="nav-register">
            Join Now
          </a>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="tag">
              YOUR NEXT GAME STARTS HERE
            </span>

            <h1>
              Play More.
              <br />
              <span>Compete Better.</span>
            </h1>

            <p>
              Discover exciting games, challenge your friends
              and climb the global leaderboard.
            </p>

            <a href="/register" className="primary-btn">
              Start Playing →
            </a>
          </div>

          <div className="hero-visual">
            🎮
          </div>
        </section>

        <section className="features" id="features">
          <div className="feature-card">
            <h3>🎮 Multiple Games</h3>
            <p>Enjoy different games in one platform.</p>
          </div>

          <div className="feature-card">
            <h3>👥 Multiplayer</h3>
            <p>Challenge friends and play together.</p>
          </div>

          <div className="feature-card">
            <h3>🏆 Leaderboard</h3>
            <p>Compete with players worldwide.</p>
          </div>
        </section>
      </main>
    </div>
  );
}

function ProtectedRoute({
  children,
}: {
  children: ReactNode;
}) {
  const token = localStorage.getItem("access_token");

  return token ? (
    children
  ) : (
    <Navigate to="/login" replace />
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Leaderboard */}
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <Leaderboard />
            </ProtectedRoute>
          }
        />

        {/* Profile and Settings */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <ProfileSettings />
            </ProtectedRoute>
          }
        />

        {/* TicTac Arena */}
        <Route
          path="/games/tictac"
          element={
            <ProtectedRoute>
              <TicTacArena />
            </ProtectedRoute>
          }
        />

        {/* Snake Rush */}
        <Route
          path="/games/snake"
          element={
            <ProtectedRoute>
              <SnakeRush />
            </ProtectedRoute>
          }
        />

        {/* Memory Match */}
        <Route
          path="/games/memory"
          element={
            <ProtectedRoute>
              <MemoryMatch />
            </ProtectedRoute>
          }
        />

        {/* Quiz Battle */}
        <Route
          path="/games/quiz"
          element={
            <ProtectedRoute>
              <QuizBattle />
            </ProtectedRoute>
          }
        />

        {/* Speed Racer */}
        <Route
          path="/games/racing"
          element={
            <ProtectedRoute>
              <SpeedRacer />
            </ProtectedRoute>
          }
        />

        {/* Robot Arena */}
        <Route
          path="/games/arena"
          element={
            <ProtectedRoute>
              <RobotArena />
            </ProtectedRoute>
          }
        />

        {/* Galaxy Defender */}
        <Route
          path="/games/galaxy-defender"
          element={
            <ProtectedRoute>
              <GalaxyDefender />
            </ProtectedRoute>
          }
        />

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
