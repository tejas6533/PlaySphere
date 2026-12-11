
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Trophy,
} from "lucide-react";
import { saveGameResult } from "../../api/games";
import "./RobotArena.css";

interface Robot {
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  speed: number;
}

interface Bullet {
  x: number;
  y: number;
  dx: number;
  dy: number;
  owner: "player" | "enemy";
}

interface Enemy {
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  speed: number;
  lastShot: number;
}

type GameStatus = "ready" | "playing" | "paused" | "over";
type GameResult = "WIN" | "LOSS";

const WIDTH = 800;
const HEIGHT = 520;
const ROBOT_SIZE = 28;

const MISSION_KILL_INTERVAL = 20;
const MISSION_HEALTH_REWARD = 30;
const STARTING_HEALTH = 200;

function RobotArena() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const playerRef = useRef<Robot>({
    x: WIDTH / 2,
    y: HEIGHT / 2,
    health: STARTING_HEALTH,
    maxHealth: STARTING_HEALTH,
    speed: 220,
  });

  const enemiesRef = useRef<Enemy[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const keysRef = useRef<Set<string>>(new Set());

  const lastTimeRef = useRef(0);
  const elapsedRef = useRef(0);
  const lastShotRef = useRef(0);
  const resultSavedRef = useRef(false);

  const scoreRef = useRef(0);
  const killsRef = useRef(0);
  const waveRef = useRef(1);
  const missionTargetRef = useRef(MISSION_KILL_INTERVAL);

  const [status, setStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);
  const [kills, setKills] = useState(0);
  const [health, setHealth] = useState(STARTING_HEALTH);
  const [wave, setWave] = useState(1);
  const [enemiesLeft, setEnemiesLeft] = useState(0);

  const [missionTarget, setMissionTarget] = useState(20);
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [missionsCompleted, setMissionsCompleted] = useState(0);

  const [bestScore, setBestScore] = useState(() => {
    const saved = localStorage.getItem("robot_arena_best");
    return saved ? Number(saved) : 0;
  });

  // Create enemies for each wave
  const createEnemies = useCallback((currentWave: number) => {
    const count = Math.min(3 + currentWave, 12);
    const newEnemies: Enemy[] = [];

    for (let index = 0; index < count; index += 1) {
      const side = index % 4;
      let x: number;
      let y: number;

      if (side === 0) {
        x = 40 + Math.random() * (WIDTH - 80);
        y = 30;
      } else if (side === 1) {
        x = WIDTH - 30;
        y = 40 + Math.random() * (HEIGHT - 80);
      } else if (side === 2) {
        x = 40 + Math.random() * (WIDTH - 80);
        y = HEIGHT - 30;
      } else {
        x = 30;
        y = 40 + Math.random() * (HEIGHT - 80);
      }

      const enemyHealth = 2 + Math.floor(currentWave / 3);

      newEnemies.push({
        x,
        y,
        health: enemyHealth,
        maxHealth: enemyHealth,
        speed: 55 + currentWave * 5,
        lastShot: 0,
      });
    }

    enemiesRef.current = newEnemies;
    setEnemiesLeft(count);
  }, []);

  // Save game result
  const saveResult = useCallback(
    (result: GameResult) => {
      if (resultSavedRef.current) {
        return;
      }

      resultSavedRef.current = true;

      const finalScore = scoreRef.current;

      if (finalScore > bestScore) {
        localStorage.setItem("robot_arena_best", String(finalScore));
        setBestScore(finalScore);
      }

      void saveGameResult({
        game_name: "Robot Arena",
        score: finalScore,
        result,
        duration_seconds: Math.floor(elapsedRef.current),
      });
    },
    [bestScore]
  );

  // Finish game only when health reaches zero
  const finishGame = useCallback(() => {
    setStatus("over");
    keysRef.current.clear();
    setHealth(0);
    saveResult("LOSS");
  }, [saveResult]);

  // Start or restart game
  const startGame = useCallback(() => {
    playerRef.current = {
      x: WIDTH / 2,
      y: HEIGHT / 2,
      health: STARTING_HEALTH,
      maxHealth: STARTING_HEALTH,
      speed: 220,
    };

    enemiesRef.current = [];
    bulletsRef.current = [];
    keysRef.current.clear();

    lastTimeRef.current = 0;
    lastShotRef.current = 0;
    elapsedRef.current = 0;
    scoreRef.current = 0;
    killsRef.current = 0;
    waveRef.current = 1;
    missionTargetRef.current = MISSION_KILL_INTERVAL;
    resultSavedRef.current = false;

    setScore(0);
    setKills(0);
    setHealth(STARTING_HEALTH);
    setWave(1);
    setEnemiesLeft(0);

    setMissionTarget(MISSION_KILL_INTERVAL);
    setMissionCompleted(false);
    setMissionsCompleted(0);

    setStatus("playing");

    createEnemies(1);
  }, [createEnemies]);

  // Shoot at the nearest enemy
  const shoot = useCallback(() => {
    const player = playerRef.current;
    const enemies = enemiesRef.current;

    if (enemies.length === 0) {
      return;
    }

    let target = enemies[0];
    let shortestDistance = Number.POSITIVE_INFINITY;

    for (const enemy of enemies) {
      const distance = Math.hypot(
        enemy.x - player.x,
        enemy.y - player.y
      );

      if (distance < shortestDistance) {
        shortestDistance = distance;
        target = enemy;
      }
    }

    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const distance = Math.hypot(dx, dy) || 1;

    bulletsRef.current = [
      ...bulletsRef.current,
      {
        x: player.x,
        y: player.y,
        dx: (dx / distance) * 430,
        dy: (dy / distance) * 430,
        owner: "player",
      },
    ];
  }, []);

  // Update one game frame
  const updateGame = useCallback(
    (time: number): boolean => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");

      if (!canvas || !context) {
        return false;
      }

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = time;
      }

      const delta = Math.min(
        (time - lastTimeRef.current) / 1000,
        0.04
      );

      lastTimeRef.current = time;
      elapsedRef.current += delta;

      const player = playerRef.current;
      const keys = keysRef.current;

      // Player movement
      let moveX = 0;
      let moveY = 0;

      if (keys.has("arrowleft") || keys.has("a")) moveX -= 1;
      if (keys.has("arrowright") || keys.has("d")) moveX += 1;
      if (keys.has("arrowup") || keys.has("w")) moveY -= 1;
      if (keys.has("arrowdown") || keys.has("s")) moveY += 1;

      const moveLength = Math.hypot(moveX, moveY) || 1;

      playerRef.current = {
        ...player,
        x: Math.max(
          ROBOT_SIZE,
          Math.min(
            WIDTH - ROBOT_SIZE,
            player.x + (moveX / moveLength) * player.speed * delta
          )
        ),
        y: Math.max(
          ROBOT_SIZE,
          Math.min(
            HEIGHT - ROBOT_SIZE,
            player.y + (moveY / moveLength) * player.speed * delta
          )
        ),
      };

      const updatedPlayer = playerRef.current;

      // Player shooting
      if (keys.has(" ") && time - lastShotRef.current > 350) {
        shoot();
        lastShotRef.current = time;
      }

      // Move enemies
      const movedEnemies = enemiesRef.current.map((enemy) => {
        const dx = updatedPlayer.x - enemy.x;
        const dy = updatedPlayer.y - enemy.y;
        const distance = Math.hypot(dx, dy) || 1;

        return {
          ...enemy,
          x: enemy.x + (dx / distance) * enemy.speed * delta,
          y: enemy.y + (dy / distance) * enemy.speed * delta,
        };
      });

      // Enemy contact damage: 10 health per second
      let playerHealth = updatedPlayer.health;

      for (const enemy of movedEnemies) {
        const distance = Math.hypot(
          enemy.x - updatedPlayer.x,
          enemy.y - updatedPlayer.y
        );

        if (distance < ROBOT_SIZE * 1.6) {
          playerHealth = Math.max(
            0,
            playerHealth - 10 * delta
          );
        }
      }

      // Enemy shooting
      const shootingEnemies = movedEnemies.map((enemy) => {
        const dx = updatedPlayer.x - enemy.x;
        const dy = updatedPlayer.y - enemy.y;
        const distance = Math.hypot(dx, dy) || 1;

        if (time - enemy.lastShot > 1500 && distance < 400) {
          bulletsRef.current = [
            ...bulletsRef.current,
            {
              x: enemy.x,
              y: enemy.y,
              dx: (dx / distance) * 230,
              dy: (dy / distance) * 230,
              owner: "enemy",
            },
          ];

          return {
            ...enemy,
            lastShot: time,
          };
        }

        return enemy;
      });

      enemiesRef.current = shootingEnemies;

      // Move bullets
      const movedBullets = bulletsRef.current.map((bullet) => ({
        ...bullet,
        x: bullet.x + bullet.dx * delta,
        y: bullet.y + bullet.dy * delta,
      }));

      const survivingBullets: Bullet[] = [];
      const damagedEnemies = enemiesRef.current.map((enemy) => ({
        ...enemy,
      }));

      for (const bullet of movedBullets) {
        if (
          bullet.x < 0 ||
          bullet.x > WIDTH ||
          bullet.y < 0 ||
          bullet.y > HEIGHT
        ) {
          continue;
        }

        let bulletHit = false;

        if (bullet.owner === "player") {
          for (let index = 0; index < damagedEnemies.length; index += 1) {
            const enemy = damagedEnemies[index];

            const distance = Math.hypot(
              enemy.x - bullet.x,
              enemy.y - bullet.y
            );

            if (distance < 23) {
              damagedEnemies[index] = {
                ...enemy,
                health: enemy.health - 1,
              };

              bulletHit = true;
              break;
            }
          }
        } else {
          const distance = Math.hypot(
            updatedPlayer.x - bullet.x,
            updatedPlayer.y - bullet.y
          );

          if (distance < 23) {
            // Enemy bullet damage reduced to 5
            playerHealth = Math.max(0, playerHealth - 5);
            bulletHit = true;
          }
        }

        if (!bulletHit) {
          survivingBullets.push(bullet);
        }
      }

      // Calculate destroyed enemies
      const remainingEnemies = damagedEnemies.filter(
        (enemy) => enemy.health > 0
      );

      const destroyedCount =
        damagedEnemies.length - remainingEnemies.length;

      if (destroyedCount > 0) {
        const previousKills = killsRef.current;

        scoreRef.current += destroyedCount * 100;
        killsRef.current += destroyedCount;

        setScore(scoreRef.current);
        setKills(killsRef.current);

        // Complete every mission crossed, including multiple thresholds
        while (killsRef.current >= missionTargetRef.current) {
          missionTargetRef.current += MISSION_KILL_INTERVAL;

          playerHealth = Math.min(
            playerRef.current.maxHealth,
            playerHealth + MISSION_HEALTH_REWARD
          );

          setMissionTarget(missionTargetRef.current);
          setMissionsCompleted((current) => current + 1);
          setMissionCompleted(true);
        }

        // Keep the previous kill count available for mission tracking
        void previousKills;
      }

      enemiesRef.current = remainingEnemies;
      bulletsRef.current = survivingBullets;

      // Update player health after mission rewards
      playerRef.current = {
        ...playerRef.current,
        health: playerHealth,
      };

      setHealth(Math.ceil(playerHealth));
      setEnemiesLeft(remainingEnemies.length);

      // Draw background
      context.clearRect(0, 0, WIDTH, HEIGHT);
      context.fillStyle = "#101827";
      context.fillRect(0, 0, WIDTH, HEIGHT);

      // Grid
      context.strokeStyle = "rgba(96, 165, 250, 0.10)";
      context.lineWidth = 1;

      for (let x = 0; x < WIDTH; x += 40) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, HEIGHT);
        context.stroke();
      }

      for (let y = 0; y < HEIGHT; y += 40) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(WIDTH, y);
        context.stroke();
      }

      // Draw enemies
      for (const enemy of remainingEnemies) {
        context.fillStyle = "#ef4444";
        context.fillRect(
          enemy.x - 14,
          enemy.y - 14,
          28,
          28
        );

        context.fillStyle = "#ffffff";
        context.font = "18px Arial";
        context.fillText("R", enemy.x - 6, enemy.y + 6);

        context.fillStyle = "#374151";
        context.fillRect(
          enemy.x - 15,
          enemy.y - 23,
          30,
          4
        );

        context.fillStyle = "#22c55e";
        context.fillRect(
          enemy.x - 15,
          enemy.y - 23,
          30 * (enemy.health / enemy.maxHealth),
          4
        );
      }

      // Draw player
      context.fillStyle = "#38bdf8";
      context.fillRect(
        playerRef.current.x - 15,
        playerRef.current.y - 15,
        30,
        30
      );

      context.fillStyle = "#ffffff";
      context.font = "18px Arial";
      context.fillText(
        "P",
        playerRef.current.x - 6,
        playerRef.current.y + 6
      );

      // Draw bullets
      for (const bullet of survivingBullets) {
        context.beginPath();
        context.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);

        context.fillStyle =
          bullet.owner === "player" ? "#facc15" : "#fb7185";

        context.fill();
      }

      // Game ends only when health reaches zero
      if (playerHealth <= 0) {
        finishGame();
        return false;
      }

      // Next wave
      if (remainingEnemies.length === 0) {
        waveRef.current += 1;
        setWave(waveRef.current);
        createEnemies(waveRef.current);
      }

      return true;
    },
    [createEnemies, finishGame, shoot]
  );

  // Animation loop
  useEffect(() => {
    if (status !== "playing") {
      return;
    }

    let animationId: number;

    const animate = (time: number) => {
      const shouldContinue = updateGame(time);

      if (shouldContinue) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animationId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [status, updateGame]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)
      ) {
        event.preventDefault();
      }

      keysRef.current.add(key);

      if (key === "escape") {
        setStatus((current) => {
          if (current === "playing") return "paused";
          if (current === "paused") return "playing";
          return current;
        });
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      keysRef.current.delete(event.key.toLowerCase());
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Clear keys when the game is paused or finished
  useEffect(() => {
    if (status !== "playing") {
      keysRef.current.clear();
    }
  }, [status]);

  // Reset mission notification after a short display
  useEffect(() => {
    if (!missionCompleted) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setMissionCompleted(false);
    }, 2500);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [missionCompleted]);

  return (
    <div className="robot-arena-page">
      <header className="robot-arena-header">
        <button
          className="robot-back-btn"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="robot-title">
          <span>🤖</span>
          <div>
            <h1>Robot Arena</h1>
            <p>Battle • Survive • Complete Missions</p>
          </div>
        </div>

        <div className="robot-best">
          <Trophy size={18} />
          Best: {bestScore}
        </div>
      </header>

      <main className="robot-arena-content">
        <section className="robot-game-panel">
          <div className="robot-stats">
            <div>
              <span>SCORE</span>
              <strong>{score}</strong>
            </div>

            <div>
              <span>KILLS</span>
              <strong>{kills}</strong>
            </div>

            <div>
              <span>NEXT MISSION</span>
              <strong>{missionTarget}</strong>
            </div>

            <div>
              <span>MISSIONS</span>
              <strong>{missionsCompleted}</strong>
            </div>

            <div>
              <span>WAVE</span>
              <strong>{wave}</strong>
            </div>

            <div>
              <span>ENEMIES</span>
              <strong>{enemiesLeft}</strong>
            </div>

            <div>
              <span>HEALTH</span>
              <strong className="robot-health-text">
                <Heart size={16} />
                {health}/{STARTING_HEALTH}
              </strong>
            </div>
          </div>

          <div className="robot-health-track">
            <div
              className="robot-health-fill"
              style={{
                width: `${(health / STARTING_HEALTH) * 100}%`,
              }}
            />
          </div>

          {missionCompleted && status === "playing" && (
            <div className="robot-mission-notice">
              🎉 MISSION COMPLETED! +{MISSION_HEALTH_REWARD} HEALTH
              <br />
              Next target: {missionTarget} kills. Keep fighting!
            </div>
          )}

          <div className="robot-canvas-wrapper">
            <canvas
              ref={canvasRef}
              width={WIDTH}
              height={HEIGHT}
              className="robot-canvas"
            />

            {status !== "playing" && (
              <div className="robot-overlay">
                {status === "ready" && (
                  <>
                    <div className="robot-overlay-icon">🤖</div>
                    <h2>Enter Robot Arena</h2>
                    <p>
                      Complete endless missions and survive!
                    </p>

                    <button
                      className="robot-primary-btn"
                      onClick={startGame}
                    >
                      <Play size={18} />
                      Start Battle
                    </button>
                  </>
                )}

                {status === "paused" && (
                  <>
                    <h2>Game Paused</h2>
                    <p>Take a break, warrior.</p>

                    <button
                      className="robot-primary-btn"
                      onClick={() => setStatus("playing")}
                    >
                      <Play size={18} />
                      Resume
                    </button>
                  </>
                )}

                {status === "over" && (
                  <>
                    <div className="robot-overlay-icon">💥</div>

                    <h2>Battle Over</h2>

                    <p>Your robot was destroyed!</p>
                    <p>Your score: {score}</p>
                    <p>Total kills: {kills}</p>
                    <p>Missions completed: {missionsCompleted}</p>
                    <p>Best score: {bestScore}</p>

                    <button
                      className="robot-primary-btn"
                      onClick={startGame}
                    >
                      <RotateCcw size={18} />
                      Play Again
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="robot-controls">
            <p>
              <strong>MOVE:</strong> WASD / Arrow Keys
            </p>

            <p>
              <strong>SHOOT:</strong> Hold SPACE
            </p>

            <button
              className="robot-pause-btn"
              disabled={status === "ready" || status === "over"}
              onClick={() =>
                setStatus((current) =>
                  current === "playing" ? "paused" : "playing"
                )
              }
            >
              <Pause size={16} />
              Pause
            </button>
          </div>
        </section>

        <aside className="robot-info-panel">
          <h2>⚔️ Mission Brief</h2>

          <p>
            Destroy robots, complete missions, and survive as long as possible.
          </p>

          <div className="robot-info-card">
            <h3>🎮 How to Play</h3>

            <ul>
              <li>Move your robot around the arena.</li>
              <li>Hold SPACE to fire at enemies.</li>
              <li>Avoid enemy contact and projectiles.</li>
              <li>Clear all enemies to unlock the next wave.</li>
              <li>Complete a new mission every 20 kills.</li>
              <li>Get 30 health back after each mission.</li>
            </ul>
          </div>

          <div className="robot-info-card">
            <h3>🏆 Mission Progress</h3>
            <p>Mission 1: 20 kills</p>
            <p>Mission 2: 40 kills</p>
            <p>Mission 3: 60 kills</p>
            <p>Mission 4: 80 kills</p>
            <p>Mission 5: 100 kills</p>
            <p>More missions continue automatically!</p>
          </div>

          <div className="robot-info-card">
            <h3>⭐ Scoring Rules</h3>
            <p>Each destroyed enemy gives you 100 points.</p>
            <p>Every 20 kills completes a mission.</p>
            <p>Each mission rewards 30 health, up to 200 HP.</p>
            <p>Your game ends only when health reaches zero.</p>
          </div>

          <div className="robot-info-card">
            <h3>💡 Tips</h3>
            <p>
              Keep moving. Staying in one place makes you an easy target.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default RobotArena;
