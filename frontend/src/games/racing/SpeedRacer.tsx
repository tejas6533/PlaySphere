
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  Home,
  Gauge,
  Trophy,
} from "lucide-react";
import { saveGameResult } from "../../api/games";
import "./SpeedRacer.css";

type GameStatus = "ready" | "playing" | "paused" | "over";

interface Car {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  speed: number;
}

const ROAD_WIDTH = 360;
const ROAD_HEIGHT = 600;
const PLAYER_WIDTH = 42;
const PLAYER_HEIGHT = 76;

const ENEMY_COLORS = ["#ef4444", "#f59e0b", "#a855f7", "#06b6d4"];

function SpeedRacer() {
  const navigate = useNavigate();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef(159);
  const enemiesRef = useRef<Car[]>([]);
  const scoreRef = useRef(0);
  const speedRef = useRef(4);

  const animationRef = useRef<number | null>(null);
  const updateGameRef = useRef<(time: number) => void>(() => {});

  const lastTimeRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const savedRef = useRef(false);

  const keysRef = useRef({
    left: false,
    right: false,
  });

  const [status, setStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);

  const [bestScore, setBestScore] = useState(() => {
    const saved = localStorage.getItem("speedRacerBest");
    return saved ? Number(saved) : 0;
  });

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  // Draw a racing car
  const drawCar = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    player = false
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, PLAYER_WIDTH, PLAYER_HEIGHT, 9);
    ctx.fill();

    // Front windshield
    ctx.fillStyle = "#bfdbfe";
    ctx.fillRect(x + 7, y + 12, 28, 17);

    // Rear windshield
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 7, y + 40, 28, 18);

    // Lights
    ctx.fillStyle = player ? "#fef08a" : "#fee2e2";
    ctx.fillRect(x + 4, y + 3, 9, 5);
    ctx.fillRect(x + 29, y + 3, 9, 5);

    // Wheels
    ctx.fillStyle = "#111827";
    ctx.fillRect(x - 4, y + 13, 5, 17);
    ctx.fillRect(x + 41, y + 13, 5, 17);
    ctx.fillRect(x - 4, y + 48, 5, 17);
    ctx.fillRect(x + 41, y + 48, 5, 17);
  };

  // Draw road and lane markings
  const drawRoad = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = "#14532d";
    ctx.fillRect(0, 0, ROAD_WIDTH, ROAD_HEIGHT);

    ctx.fillStyle = "#374151";
    ctx.fillRect(30, 0, 300, ROAD_HEIGHT);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(30, 0, 5, ROAD_HEIGHT);
    ctx.fillRect(325, 0, 5, ROAD_HEIGHT);

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.setLineDash([35, 28]);

    const offset = (scoreRef.current * 3) % 63;

    ctx.beginPath();
    ctx.moveTo(130, -63 + offset);
    ctx.lineTo(130, ROAD_HEIGHT);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(230, -63 + offset);
    ctx.lineTo(230, ROAD_HEIGHT);
    ctx.stroke();

    ctx.setLineDash([]);
  };

  // Render the complete game
  const renderGame = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, ROAD_WIDTH, ROAD_HEIGHT);

    drawRoad(ctx);

    enemiesRef.current.forEach((enemy) => {
      drawCar(ctx, enemy.x, enemy.y, enemy.color);
    });

    drawCar(
      ctx,
      playerRef.current,
      ROAD_HEIGHT - PLAYER_HEIGHT - 25,
      "#2563eb",
      true
    );
  }, []);

  // Save the game result
  const finishGame = useCallback(() => {
    if (savedRef.current) return;

    savedRef.current = true;
    setStatus("over");

    const finalScore = Math.floor(scoreRef.current);
    const newBest = Math.max(bestScore, finalScore);

    setBestScore(newBest);

    localStorage.setItem("speedRacerBest", String(newBest));

    setSaving(true);

    void saveGameResult({
      game_name: "Speed Racer",
      score: finalScore,
      result: "LOSS",
      duration_seconds: 0,
    })
      .then(() => {
        setSaveMessage("Game result saved successfully!");
      })
      .catch(() => {
        setSaveMessage("Could not save result. Check your connection.");
      })
      .finally(() => {
        setSaving(false);
      });
  }, [bestScore]);

  // Main game animation
  const updateGame = useCallback(
    (time: number) => {
      if (status !== "playing") return;

      const delta = Math.min(time - lastTimeRef.current, 40);
      lastTimeRef.current = time;

      const movement = (delta / 16) * 5;

      // Player movement
      if (keysRef.current.left) {
        playerRef.current = Math.max(
          39,
          playerRef.current - movement
        );
      }

      if (keysRef.current.right) {
        playerRef.current = Math.min(
          ROAD_WIDTH - PLAYER_WIDTH - 39,
          playerRef.current + movement
        );
      }

      // Increase speed gradually
      speedRef.current = 4 + Math.min(scoreRef.current / 150, 8);

      // Spawn enemy cars
      spawnTimerRef.current += delta;

      const spawnInterval = Math.max(
        450,
        1100 - speedRef.current * 55
      );

      if (spawnTimerRef.current > spawnInterval) {
        spawnTimerRef.current = 0;

        const lanes = [59, 159, 259];
        const lane = lanes[Math.floor(Math.random() * lanes.length)];

        enemiesRef.current.push({
          x: lane,
          y: -PLAYER_HEIGHT,
          width: PLAYER_WIDTH,
          height: PLAYER_HEIGHT,
          color:
            ENEMY_COLORS[
              Math.floor(Math.random() * ENEMY_COLORS.length)
            ],
          speed: speedRef.current,
        });
      }

      // Move enemy cars and detect collision
      const playerY = ROAD_HEIGHT - PLAYER_HEIGHT - 25;
      let collisionDetected = false;

      enemiesRef.current.forEach((enemy) => {
        enemy.y += enemy.speed * (delta / 16);

        const collision =
          playerRef.current < enemy.x + PLAYER_WIDTH - 8 &&
          playerRef.current + PLAYER_WIDTH - 8 > enemy.x &&
          playerY < enemy.y + PLAYER_HEIGHT - 8 &&
          playerY + PLAYER_HEIGHT - 8 > enemy.y;

        if (collision) {
          collisionDetected = true;
        }
      });

      enemiesRef.current = enemiesRef.current.filter(
        (enemy) => enemy.y < ROAD_HEIGHT + PLAYER_HEIGHT
      );

      if (collisionDetected) {
        finishGame();
        renderGame();
        return;
      }

      // Update score
      scoreRef.current += delta / 100;
      setScore(Math.floor(scoreRef.current));

      renderGame();

      // Continue animation using the latest function
      animationRef.current = requestAnimationFrame(
        updateGameRef.current
      );
    },
    [status, finishGame, renderGame]
  );

  // Keep the animation ref updated
  useEffect(() => {
    updateGameRef.current = updateGame;
  }, [updateGame]);

  // Start or resume game animation
  useEffect(() => {
    if (status === "playing") {
      lastTimeRef.current = performance.now();

      animationRef.current = requestAnimationFrame(
        updateGameRef.current
      );
    } else {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }

      renderGame();
    }

    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [status, renderGame]);

  // Start a new race
  const startGame = () => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    playerRef.current = 159;
    enemiesRef.current = [];
    scoreRef.current = 0;
    speedRef.current = 4;
    spawnTimerRef.current = 0;

    lastTimeRef.current = performance.now();

    savedRef.current = false;

    keysRef.current = {
      left: false,
      right: false,
    };

    setScore(0);
    setSaveMessage("");
    setSaving(false);
    setStatus("playing");
  };

  // Pause and resume
  const togglePause = () => {
    setStatus((current) => {
      if (current === "playing") {
        keysRef.current = { left: false, right: false };
        return "paused";
      }

      if (current === "paused") {
        lastTimeRef.current = performance.now();
        return "playing";
      }

      return current;
    });
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        ["ArrowLeft", "ArrowRight", " "].includes(event.key)
      ) {
        event.preventDefault();
      }

      if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
      ) {
        keysRef.current.left = true;
      }

      if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
      ) {
        keysRef.current.right = true;
      }

      if (event.key === " " && status === "playing") {
        togglePause();
      } else if (event.key === " " && status === "paused") {
        togglePause();
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
      ) {
        keysRef.current.left = false;
      }

      if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
      ) {
        keysRef.current.right = false;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [status]);

  // Initial canvas rendering
  useEffect(() => {
    renderGame();
  }, [renderGame]);

  return (
    <main className="racing-page">
      <header className="racing-header">
        <button
          className="racing-back"
          onClick={() => navigate("/dashboard")}
        >
          <Home size={18} />
          Dashboard
        </button>

        <div className="racing-title">
          <span>🏁</span>

          <div>
            <h1>Speed Racer</h1>
            <p>Race fast. Avoid traffic. Beat your record.</p>
          </div>
        </div>

        <div className="racing-best">
          <Trophy size={18} />
          Best: {bestScore}
        </div>
      </header>

      <section className="racing-layout">
        <div className="racing-game-card">
          <div className="racing-stats">
            <div>
              <span>YOUR SCORE</span>
              <strong>{score}</strong>
            </div>

            <div>
              <span>SPEED</span>
              <strong>
                <Gauge size={17} />
                {Math.floor(4 + score / 150)}x
              </strong>
            </div>
          </div>

          <div className="racing-canvas-wrapper">
            <canvas
              ref={canvasRef}
              width={ROAD_WIDTH}
              height={ROAD_HEIGHT}
              className="racing-canvas"
            />

            {status !== "playing" && (
              <div className="racing-overlay">
                {status === "ready" && (
                  <>
                    <span className="racing-overlay-icon">🏎️</span>
                    <h2>Ready to Race?</h2>
                    <p>
                      Avoid traffic and survive as long as possible.
                    </p>

                    <button
                      className="racing-primary"
                      onClick={startGame}
                    >
                      <Play size={18} />
                      Start Race
                    </button>
                  </>
                )}

                {status === "paused" && (
                  <>
                    <h2>Game Paused</h2>
                    <p>Take a breath. Your race is waiting.</p>

                    <button
                      className="racing-primary"
                      onClick={togglePause}
                    >
                      <Play size={18} />
                      Resume
                    </button>
                  </>
                )}

                {status === "over" && (
                  <>
                    <span className="racing-overlay-icon">💥</span>
                    <h2>Race Over!</h2>
                    <p>Your score: {score}</p>
                    <p>Best score: {bestScore}</p>

                    <button
                      className="racing-primary"
                      onClick={startGame}
                    >
                      <RotateCcw size={18} />
                      Race Again
                    </button>

                    <small>
                      {saving ? "Saving result..." : saveMessage}
                    </small>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="racing-controls">
            <button
              aria-label="Move left"
              onPointerDown={() => {
                keysRef.current.left = true;
              }}
              onPointerUp={() => {
                keysRef.current.left = false;
              }}
              onPointerLeave={() => {
                keysRef.current.left = false;
              }}
              onPointerCancel={() => {
                keysRef.current.left = false;
              }}
            >
              <ArrowLeft />
            </button>

            <button
              className="racing-pause"
              onClick={togglePause}
              disabled={
                status === "ready" || status === "over"
              }
            >
              {status === "paused" ? <Play /> : <Pause />}
              {status === "paused" ? "Resume" : "Pause"}
            </button>

            <button
              aria-label="Move right"
              onPointerDown={() => {
                keysRef.current.right = true;
              }}
              onPointerUp={() => {
                keysRef.current.right = false;
              }}
              onPointerLeave={() => {
                keysRef.current.right = false;
              }}
              onPointerCancel={() => {
                keysRef.current.right = false;
              }}
            >
              <ArrowRight />
            </button>
          </div>
        </div>

        <aside className="racing-info">
          <h2>🏎️ How to Play</h2>

          <p>
            Control your blue racing car and avoid incoming traffic.
          </p>

          <div className="racing-instruction">
            <strong>← →</strong>
            <span>Move your car</span>
          </div>

          <div className="racing-instruction">
            <strong>A / D</strong>
            <span>Alternative controls</span>
          </div>

          <div className="racing-instruction">
            <strong>SPACE</strong>
            <span>Pause or resume</span>
          </div>

          <div className="racing-tip">
            <Trophy size={22} />

            <div>
              <strong>Beat your record</strong>
              <p>
                Survive longer to earn a higher score!
              </p>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default SpeedRacer;
