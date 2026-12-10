
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Gamepad2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { saveGameResult } from "../../api/games";
import "./SnakeRush.css";

type Position = {
  x: number;
  y: number;
};

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type GameStatus = "ready" | "playing" | "paused" | "gameover";
type SaveStatus = "idle" | "saving" | "saved" | "error";

const GRID_SIZE = 20;

const INITIAL_SNAKE: Position[] = [
  { x: 5, y: 10 },
  { x: 4, y: 10 },
  { x: 3, y: 10 },
];

const createFood = (snake: Position[]): Position => {
  let position: Position;

  do {
    position = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  } while (
    snake.some(
      (segment) =>
        segment.x === position.x && segment.y === position.y
    )
  );

  return position;
};

function SnakeRush() {
  const navigate = useNavigate();

  const [snake, setSnake] = useState<Position[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Position>({ x: 14, y: 10 });

  const [direction, setDirection] = useState<Direction>("RIGHT");
  const [status, setStatus] = useState<GameStatus>("ready");

  const [score, setScore] = useState(0);

  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem("snake_high_score")) || 0;
  });

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  // Store elapsed playing time without using Date.now()
  const elapsedTimeRef = useRef(0);

  // Prevent duplicate history entries
  const savedAttemptRef = useRef(false);

  const speed = Math.max(65, 150 - score * 5);

  // Save high score
  useEffect(() => {
    localStorage.setItem("snake_high_score", String(highScore));
  }, [highScore]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      const directions: Record<string, Direction> = {
        arrowup: "UP",
        w: "UP",
        arrowdown: "DOWN",
        s: "DOWN",
        arrowleft: "LEFT",
        a: "LEFT",
        arrowright: "RIGHT",
        d: "RIGHT",
      };

      const newDirection = directions[key];

      if (!newDirection) return;

      event.preventDefault();

      setDirection((currentDirection) => {
        if (
          (currentDirection === "UP" && newDirection === "DOWN") ||
          (currentDirection === "DOWN" && newDirection === "UP") ||
          (currentDirection === "LEFT" && newDirection === "RIGHT") ||
          (currentDirection === "RIGHT" && newDirection === "LEFT")
        ) {
          return currentDirection;
        }

        return newDirection;
      });
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Main game loop
  useEffect(() => {
    if (status !== "playing") return;

    const timer = window.setInterval(() => {
      // Count only active playing time
      elapsedTimeRef.current += speed;

      const head = snake[0];

      const newHead: Position = { ...head };

      switch (direction) {
        case "UP":
          newHead.y -= 1;
          break;

        case "DOWN":
          newHead.y += 1;
          break;

        case "LEFT":
          newHead.x -= 1;
          break;

        case "RIGHT":
          newHead.x += 1;
          break;
      }

      const ateFood =
        newHead.x === food.x && newHead.y === food.y;

      const nextSnake = [newHead, ...snake];

      if (!ateFood) {
        nextSnake.pop();
      }

      // Check wall collision
      const hitWall =
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE;

      // Check self collision
      const hitSelf = nextSnake
        .slice(1)
        .some(
          (segment) =>
            segment.x === newHead.x &&
            segment.y === newHead.y
        );

      if (hitWall || hitSelf) {
        setStatus("gameover");
        return;
      }

      setSnake(nextSnake);

      if (ateFood) {
        const newScore = score + 1;

        setScore(newScore);

        if (newScore > highScore) {
          setHighScore(newScore);
        }

        setFood(createFood(nextSnake));
      }
    }, speed);

    return () => {
      window.clearInterval(timer);
    };
  }, [status, snake, direction, food, speed, score, highScore]);

  // Save completed game to backend
  useEffect(() => {
    if (status !== "gameover" || savedAttemptRef.current) {
      return;
    }

    savedAttemptRef.current = true;
    setSaveStatus("saving");

    const result = score >= 10 ? "WIN" : "LOSS";

    const duration = Math.floor(
      elapsedTimeRef.current / 1000
    );

    const saveResult = async () => {
      try {
        await saveGameResult({
          game_name: "Snake Rush",
          score,
          result,
          duration_seconds: duration,
        });

        setSaveStatus("saved");
      } catch (error) {
        console.error("Failed to save Snake Rush result:", error);
        setSaveStatus("error");
      }
    };

    void saveResult();
  }, [status, score]);

  // Start or resume game
  const startGame = () => {
    if (status === "ready" || status === "gameover") {
      setSnake(INITIAL_SNAKE);
      setFood(createFood(INITIAL_SNAKE));
      setDirection("RIGHT");
      setScore(0);

      elapsedTimeRef.current = 0;
      savedAttemptRef.current = false;

      setSaveStatus("idle");
    }

    setStatus("playing");
  };

  // Pause and resume
  const togglePause = () => {
    if (status === "playing") {
      setStatus("paused");
    } else if (status === "paused") {
      setStatus("playing");
    }
  };

  // Restart game
  const restartGame = () => {
    setSnake(INITIAL_SNAKE);
    setFood(createFood(INITIAL_SNAKE));
    setDirection("RIGHT");
    setScore(0);

    elapsedTimeRef.current = 0;
    savedAttemptRef.current = false;

    setSaveStatus("idle");
    setStatus("playing");
  };

  // Mobile controls
  const changeDirection = (newDirection: Direction) => {
    setDirection((currentDirection) => {
      if (
        (currentDirection === "UP" && newDirection === "DOWN") ||
        (currentDirection === "DOWN" && newDirection === "UP") ||
        (currentDirection === "LEFT" && newDirection === "RIGHT") ||
        (currentDirection === "RIGHT" && newDirection === "LEFT")
      ) {
        return currentDirection;
      }

      return newDirection;
    });
  };

  return (
    <div className="snake-page">
      <div className="snake-container">

        {/* Header */}
        <header className="snake-header">
          <button
            className="snake-back"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={18} />
            Dashboard
          </button>

          <div className="snake-heading">
            <span>SNAKE RUSH · PLAYSPHERE ORIGINAL</span>
            <h1>Snake Rush</h1>
            <p>Eat. Grow. Survive. Beat your high score.</p>
          </div>
        </header>

        {/* Score cards */}
        <div className="snake-stats">
          <div className="snake-stat">
            <Gamepad2 size={21} />
            <div>
              <span>Current Score</span>
              <strong>{score}</strong>
            </div>
          </div>

          <div className="snake-stat">
            <Trophy size={21} />
            <div>
              <span>Best Score</span>
              <strong>{highScore}</strong>
            </div>
          </div>

          <div className="snake-stat">
            <span className="speed-icon">⚡</span>
            <div>
              <span>Game Speed</span>
              <strong>{Math.round(150 / speed * 10) / 10}x</strong>
            </div>
          </div>
        </div>

        {/* Game */}
        <div className="snake-game-card">

          <div className="snake-game-top">
            <div>
              <span className="snake-live-dot" />
              {status === "playing"
                ? "Game in progress"
                : status === "paused"
                  ? "Game paused"
                  : status === "gameover"
                    ? "Game over"
                    : "Ready to play"}
            </div>

            <button
              className="snake-pause-btn"
              onClick={togglePause}
              disabled={status === "ready" || status === "gameover"}
            >
              {status === "playing" ? (
                <>
                  <Pause size={16} /> Pause
                </>
              ) : (
                <>
                  <Play size={16} /> Resume
                </>
              )}
            </button>
          </div>

          {/* Game board */}
          <div className="snake-board-wrapper">
            <div
              className="snake-board"
              style={{
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
              }}
            >
              {Array.from(
                { length: GRID_SIZE * GRID_SIZE },
                (_, index) => {
                  const x = index % GRID_SIZE;
                  const y = Math.floor(index / GRID_SIZE);

                  const isSnake = snake.some(
                    (segment) => segment.x === x && segment.y === y
                  );

                  const isHead =
                    snake[0].x === x && snake[0].y === y;

                  const isFood = food.x === x && food.y === y;

                  return (
                    <div
                      key={index}
                      className={[
                        "snake-cell",
                        isSnake ? "snake-body" : "",
                        isHead ? "snake-head" : "",
                        isFood ? "snake-food" : "",
                      ].join(" ")}
                    >
                      {isFood && "●"}
                    </div>
                  );
                }
              )}

              {status !== "playing" && (
                <div className="snake-overlay">
                  <div className="snake-overlay-content">

                    {status === "ready" && (
                      <>
                        <span>🐍</span>
                        <h2>Ready to Play?</h2>
                        <p>Collect food and grow your snake!</p>
                      </>
                    )}

                    {status === "paused" && (
                      <>
                        <span>⏸️</span>
                        <h2>Game Paused</h2>
                        <p>Take a break. Resume when ready.</p>
                      </>
                    )}

                    {status === "gameover" && (
                      <>
                        <span>💥</span>
                        <h2>Game Over!</h2>
                        <p>Your score: {score}</p>

                        {score >= highScore && score > 0 && (
                          <strong>New High Score!</strong>
                        )}

                        <div className="snake-save-status">
                          {saveStatus === "saving" && (
                            <p>Saving game result...</p>
                          )}

                          {saveStatus === "saved" && (
                            <p className="snake-save-success">
                              ✓ Game result saved!
                            </p>
                          )}

                          {saveStatus === "error" && (
                            <p className="snake-save-error">
                              Unable to save result. Check your connection.
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    <button
                      className="snake-start-btn"
                      onClick={startGame}
                    >
                      <Play size={17} />
                      {status === "paused"
                        ? "Resume Game"
                        : status === "gameover"
                          ? "Play Again"
                          : "Start Game"}
                    </button>

                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Game actions */}
          <div className="snake-actions">
            <button
              className="snake-restart-btn"
              onClick={restartGame}
            >
              <RotateCcw size={17} />
              Restart Game
            </button>
          </div>

          {/* Mobile controls */}
          <div className="snake-mobile-controls">
            <button onClick={() => changeDirection("UP")}>↑</button>

            <div>
              <button onClick={() => changeDirection("LEFT")}>←</button>
              <button onClick={() => changeDirection("DOWN")}>↓</button>
              <button onClick={() => changeDirection("RIGHT")}>→</button>
            </div>
          </div>

        </div>

        {/* Instructions */}
        <section className="snake-instructions">
          <h3>How to Play</h3>

          <div className="snake-instruction-grid">
            <p><strong>01</strong> Use Arrow keys or WASD to move.</p>
            <p><strong>02</strong> Collect the food to grow.</p>
            <p><strong>03</strong> Avoid walls and your own body.</p>
            <p><strong>04</strong> Your speed increases as you score.</p>
          </div>
        </section>

      </div>
    </div>
  );
}

export default SnakeRush;
