
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Trophy,
} from "lucide-react";
import { saveGameResult } from "../../api/games";
import "./GalaxyDefender.css";

interface Player {
  x: number;
  y: number;
  health: number;
  shield: number;
  speed: number;
}

interface Bullet {
  x: number;
  y: number;
  speed: number;
  damage: number;
  owner: "player" | "enemy";
  vx: number;
  vy: number;
}

interface Enemy {
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  speed: number;
  size: number;
  type: "normal" | "fast" | "heavy" | "boss";
  shootTimer: number;
  attackDamage: number;
}

interface Asteroid {
  x: number;
  y: number;
  size: number;
  speed: number;
  rotation: number;
  rotationSpeed: number;
}

interface PowerUp {
  x: number;
  y: number;
  type: "health" | "shield" | "rapid" | "triple";
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

type GameStatus = "ready" | "playing" | "paused" | "over" | "won";

const WIDTH = 900;
const HEIGHT = 560;
const PLAYER_SIZE = 24;
const MAX_HEALTH = 100;
const TARGET_KILLS = 50;

function GalaxyDefender() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const playerRef = useRef<Player>({
    x: WIDTH / 2,
    y: HEIGHT - 80,
    health: MAX_HEALTH,
    shield: 0,
    speed: 320,
  });

  const bulletsRef = useRef<Bullet[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const asteroidsRef = useRef<Asteroid[]>([]);
  const powerUpsRef = useRef<PowerUp[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const keysRef = useRef<Set<string>>(new Set());

  const starsRef = useRef(
    Array.from({ length: 130 }, (_, index) => ({
      x: (index * 137.5) % WIDTH,
      y: (index * 83.7) % HEIGHT,
      size: 0.5 + ((index * 17) % 20) / 10,
      speed: 15 + ((index * 29) % 65),
      alpha: 0.2 + ((index * 13) % 60) / 100,
    }))
  );

  const lastTimeRef = useRef(0);
  const lastShotRef = useRef(0);
  const elapsedRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const asteroidTimerRef = useRef(0);
  const scoreRef = useRef(0);
  const killsRef = useRef(0);
  const waveRef = useRef(1);
  const resultSavedRef = useRef(false);
  const rapidFireUntilRef = useRef(0);
  const invulnerableUntilRef = useRef(0);
  const bossWavesRef = useRef(new Set<number>());
  const shakeRef = useRef(0);
  const weaponLevelRef = useRef(1);

  const [status, setStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);
  const [kills, setKills] = useState(0);
  const [health, setHealth] = useState(MAX_HEALTH);
  const [shield, setShield] = useState(0);
  const [wave, setWave] = useState(1);

  const [bestScore, setBestScore] = useState(() => {
    const saved = localStorage.getItem("galaxy_defender_best");
    return saved ? Number(saved) : 0;
  });

  const [rapidActive, setRapidActive] = useState(false);
  const [weaponLevel, setWeaponLevel] = useState(1);

  // Save game result
  const saveResult = useCallback(
    (result: "WIN" | "LOSS") => {
      if (resultSavedRef.current) return;

      resultSavedRef.current = true;

      const finalScore = scoreRef.current;

      if (finalScore > bestScore) {
        localStorage.setItem(
          "galaxy_defender_best",
          String(finalScore)
        );
        setBestScore(finalScore);
      }

      void saveGameResult({
        game_name: "Galaxy Defender",
        score: finalScore,
        result,
        duration_seconds: Math.floor(elapsedRef.current),
      });
    },
    [bestScore]
  );

  // Create explosion particles
  const createExplosion = useCallback(
    (x: number, y: number, color: string, amount = 12) => {
      for (let index = 0; index < amount; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 180;
        const life = 0.35 + Math.random() * 0.55;

        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          size: 2 + Math.random() * 4,
          color,
        });
      }
    },
    []
  );

  // Spawn enemies
  const spawnEnemy = useCallback(() => {
    const currentWave = waveRef.current;
    const random = Math.random();

    let type: Enemy["type"] = "normal";

    const isBossWave =
      currentWave % 5 === 0 &&
      !bossWavesRef.current.has(currentWave);

    if (isBossWave) {
      type = "boss";
      bossWavesRef.current.add(currentWave);
    } else if (random < 0.2) {
      type = "fast";
    } else if (random < 0.35) {
      type = "heavy";
    }

    const size =
      type === "boss" ? 65 :
      type === "heavy" ? 30 : 21;

    const healthValue =
      type === "boss"
        ? 35 + currentWave * 5
        : type === "heavy"
          ? 5
          : type === "fast"
            ? 1
            : 2;

    const attackDamage =
      type === "boss" ? 8.5 :
      type === "heavy" ? 6 :
      type === "fast" ? 5 :
      4;

    enemiesRef.current.push({
      x:
        type === "boss"
          ? WIDTH / 2
          : 40 + Math.random() * (WIDTH - 80),
      y: -size,
      health: healthValue,
      maxHealth: healthValue,
      speed:
        type === "boss"
          ? 35
          : type === "fast"
            ? 125 + currentWave * 3
            : 65 + currentWave * 2,
      size,
      type,
      shootTimer: 0,
      attackDamage,
    });
  }, []);

  // Start or restart game
  const startGame = useCallback(() => {
    playerRef.current = {
      x: WIDTH / 2,
      y: HEIGHT - 80,
      health: MAX_HEALTH,
      shield: 0,
      speed: 320,
    };

    bulletsRef.current = [];
    enemiesRef.current = [];
    asteroidsRef.current = [];
    powerUpsRef.current = [];
    particlesRef.current = [];
    keysRef.current.clear();

    lastTimeRef.current = 0;
    lastShotRef.current = 0;
    elapsedRef.current = 0;
    spawnTimerRef.current = 0;
    asteroidTimerRef.current = 0;

    scoreRef.current = 0;
    killsRef.current = 0;
    waveRef.current = 1;
    resultSavedRef.current = false;

    rapidFireUntilRef.current = 0;
    invulnerableUntilRef.current = 0;
    bossWavesRef.current.clear();
    shakeRef.current = 0;

    weaponLevelRef.current = 1;

    setScore(0);
    setKills(0);
    setHealth(MAX_HEALTH);
    setShield(0);
    setWave(1);
    setRapidActive(false);
    setWeaponLevel(1);

    setStatus("playing");
  }, []);

  // Player loses the mission
  const endGame = useCallback(() => {
    playerRef.current.health = 0;
    setHealth(0);
    keysRef.current.clear();
    setStatus("over");
    saveResult("LOSS");
  }, [saveResult]);

  // Player wins the mission
  const winGame = useCallback(() => {
    keysRef.current.clear();
    setStatus("won");
    saveResult("WIN");
  }, [saveResult]);

  // Main game update
  const updateGame = useCallback(
    (time: number): boolean => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");

      if (!canvas || !ctx) return true;

      const delta = lastTimeRef.current
        ? Math.min((time - lastTimeRef.current) / 1000, 0.04)
        : 0;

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

      if (moveX !== 0 || moveY !== 0) {
        const movementLength = Math.hypot(moveX, moveY);

        player.x += (moveX / movementLength) * player.speed * delta;
        player.y += (moveY / movementLength) * player.speed * delta;
      }

      player.x = Math.max(
        PLAYER_SIZE,
        Math.min(WIDTH - PLAYER_SIZE, player.x)
      );

      player.y = Math.max(
        PLAYER_SIZE,
        Math.min(HEIGHT - PLAYER_SIZE, player.y)
      );

      // Player shooting
      const fireInterval =
        time < rapidFireUntilRef.current ? 110 : 260;

      if (keys.has(" ") && time - lastShotRef.current > fireInterval) {
        const bulletY = player.y - PLAYER_SIZE;

        if (weaponLevelRef.current >= 3) {
          // Triple Shot
          bulletsRef.current.push(
            {
              x: player.x,
              y: bulletY,
              speed: 560,
              damage: 1,
              owner: "player",
              vx: 0,
              vy: -1,
            },
            {
              x: player.x - 5,
              y: bulletY,
              speed: 560,
              damage: 1,
              owner: "player",
              vx: -0.28,
              vy: -1,
            },
            {
              x: player.x + 5,
              y: bulletY,
              speed: 560,
              damage: 1,
              owner: "player",
              vx: 0.28,
              vy: -1,
            }
          );
        } else {
          // Normal single shot
          bulletsRef.current.push({
            x: player.x,
            y: bulletY,
            speed: 560,
            damage: 1,
            owner: "player",
            vx: 0,
            vy: -1,
          });
        }

        lastShotRef.current = time;
      }

      // Enemy spawning
      spawnTimerRef.current += delta;

      const spawnInterval = Math.max(
        0.55,
        1.7 - waveRef.current * 0.06
      );

      if (spawnTimerRef.current >= spawnInterval) {
        spawnTimerRef.current = 0;

        if (enemiesRef.current.length < 9) {
          spawnEnemy();
        }
      }

      // Wave progression
      const nextWave = Math.floor(killsRef.current / 20) + 1;

      if (nextWave > waveRef.current) {
        waveRef.current = nextWave;
        setWave(nextWave);
      }

      // Asteroids
      asteroidTimerRef.current += delta;

      if (asteroidTimerRef.current > 1.4) {
        asteroidTimerRef.current = 0;

        asteroidsRef.current.push({
          x: Math.random() * WIDTH,
          y: -30,
          size: 12 + Math.random() * 20,
          speed: 70 + Math.random() * 70,
          rotation: 0,
          rotationSpeed: Math.random() * 2 - 1,
        });
      }

      asteroidsRef.current.forEach((asteroid) => {
        asteroid.y += asteroid.speed * delta;
        asteroid.rotation += asteroid.rotationSpeed * delta;
      });

      asteroidsRef.current = asteroidsRef.current.filter(
        (asteroid) => asteroid.y < HEIGHT + 40
      );

      // Enemy movement and attacks
      enemiesRef.current.forEach((enemy) => {
        enemy.y += enemy.speed * delta;

        if (enemy.type === "boss") {
          enemy.x += Math.sin(time / 500) * 80 * delta;
          enemy.x = Math.max(70, Math.min(WIDTH - 70, enemy.x));
        }

        enemy.shootTimer += delta;

        const shootInterval =
          enemy.type === "boss" ? 0.85 :
          enemy.type === "heavy" ? 1.5 :
          enemy.type === "fast" ? 1.8 : 2.2;

        if (enemy.shootTimer >= shootInterval) {
          enemy.shootTimer = 0;

          const directionX = player.x - enemy.x;
          const directionY = player.y - enemy.y;
          const distance = Math.hypot(directionX, directionY) || 1;

          const velocityX = directionX / distance;
          const velocityY = directionY / distance;

          const bulletSpeed =
            enemy.type === "boss" ? 240 :
            enemy.type === "fast" ? 220 : 190;

          if (enemy.type === "boss") {
            [-0.25, 0, 0.25].forEach((spread) => {
              bulletsRef.current.push({
                x: enemy.x,
                y: enemy.y + enemy.size / 2,
                speed: bulletSpeed,
                damage: enemy.attackDamage,
                owner: "enemy",
                vx: velocityX + spread,
                vy: velocityY,
              });
            });
          } else {
            bulletsRef.current.push({
              x: enemy.x,
              y: enemy.y + enemy.size / 2,
              speed: bulletSpeed,
              damage: enemy.attackDamage,
              owner: "enemy",
              vx: velocityX,
              vy: velocityY,
            });
          }
        }

        if (
          enemy.type !== "boss" &&
          enemy.y > HEIGHT + enemy.size
        ) {
          enemy.health = 0;
        }
      });

      // Bullet movement
      bulletsRef.current.forEach((bullet) => {
        const length = Math.hypot(bullet.vx, bullet.vy) || 1;

        bullet.x += (bullet.vx / length) * bullet.speed * delta;
        bullet.y += (bullet.vy / length) * bullet.speed * delta;
      });

      // Player bullet collision
      bulletsRef.current.forEach((bullet) => {
        if (bullet.owner !== "player" || bullet.damage <= 0) return;

        enemiesRef.current.forEach((enemy) => {
          const distance = Math.hypot(
            bullet.x - enemy.x,
            bullet.y - enemy.y
          );

          if (distance < enemy.size / 2 + 6) {
            enemy.health -= bullet.damage;
            bullet.damage = 0;

            createExplosion(
              bullet.x,
              bullet.y,
              "#38bdf8",
              3
            );
          }
        });
      });

      // Enemy bullet collision
      bulletsRef.current.forEach((bullet) => {
        if (bullet.owner !== "enemy" || bullet.damage <= 0) return;

        const distance = Math.hypot(
          bullet.x - player.x,
          bullet.y - player.y
        );

        if (
          distance < PLAYER_SIZE &&
          time > invulnerableUntilRef.current
        ) {
          if (player.shield > 0) {
            player.shield = Math.max(
              0,
              player.shield - bullet.damage
            );
          } else {
            player.health -= bullet.damage;
          }

          createExplosion(
            player.x,
            player.y,
            "#fb7185",
            8
          );

          shakeRef.current = 8;
          bullet.damage = 0;
          invulnerableUntilRef.current = time + 350;
        }
      });

      // Asteroid collision
      asteroidsRef.current.forEach((asteroid) => {
        const distance = Math.hypot(
          asteroid.x - player.x,
          asteroid.y - player.y
        );

        if (
          distance < asteroid.size / 2 + PLAYER_SIZE &&
          time > invulnerableUntilRef.current
        ) {
          if (player.shield > 0) {
            player.shield = Math.max(0, player.shield - 15);
          } else {
            player.health -= 12;
          }

          createExplosion(
            asteroid.x,
            asteroid.y,
            "#f97316",
            10
          );

          asteroid.y = HEIGHT + 100;
          shakeRef.current = 8;
          invulnerableUntilRef.current = time + 500;
        }
      });

      // Remove used bullets
      bulletsRef.current = bulletsRef.current.filter(
        (bullet) =>
          bullet.damage > 0 &&
          bullet.y > -20 &&
          bullet.y < HEIGHT + 20 &&
          bullet.x > -20 &&
          bullet.x < WIDTH + 20
      );

      // Enemy destroyed
      const defeated = enemiesRef.current.filter(
        (enemy) => enemy.health <= 0
      );

      if (defeated.length > 0) {
        defeated.forEach((enemy) => {
          const points =
            enemy.type === "boss"
              ? 1500
              : enemy.type === "heavy"
                ? 300
                : enemy.type === "fast"
                  ? 200
                  : 100;

          scoreRef.current += points;
          killsRef.current += 1;

          createExplosion(
            enemy.x,
            enemy.y,
            enemy.type === "boss" ? "#c084fc" : "#fb7185",
            enemy.type === "boss" ? 45 : 16
          );

          // Power-up drop
          if (Math.random() < 0.18) {
            const types: PowerUp["type"][] = [
              "health",
              "shield",
              "rapid",
              "triple",
            ];

            powerUpsRef.current.push({
              x: enemy.x,
              y: enemy.y,
              type: types[
                Math.floor(Math.random() * types.length)
              ],
              speed: 85,
            });
          }
        });

        setScore(scoreRef.current);
        setKills(killsRef.current);

        // Victory condition: 50 kills
        if (killsRef.current >= TARGET_KILLS) {
          winGame();
          return false;
        }
      }

      enemiesRef.current = enemiesRef.current.filter(
        (enemy) => enemy.health > 0
      );

      // Power-up movement and collection
      powerUpsRef.current.forEach((powerUp) => {
        powerUp.y += powerUp.speed * delta;

        const distance = Math.hypot(
          powerUp.x - player.x,
          powerUp.y - player.y
        );

        if (distance < 30) {
          if (powerUp.type === "health") {
            player.health = Math.min(
              MAX_HEALTH,
              player.health + 25
            );
          } else if (powerUp.type === "shield") {
            player.shield = Math.min(
              50,
              player.shield + 25
            );
          } else if (powerUp.type === "rapid") {
            rapidFireUntilRef.current = time + 7000;
          } else if (powerUp.type === "triple") {
            weaponLevelRef.current = 3;
            setWeaponLevel(3);
          }

          const powerColor =
            powerUp.type === "health"
              ? "#22c55e"
              : powerUp.type === "shield"
                ? "#38bdf8"
                : powerUp.type === "rapid"
                  ? "#facc15"
                  : "#c084fc";

          createExplosion(
            powerUp.x,
            powerUp.y,
            powerColor,
            12
          );

          powerUp.y = HEIGHT + 100;
        }
      });

      powerUpsRef.current = powerUpsRef.current.filter(
        (powerUp) => powerUp.y < HEIGHT + 30
      );

      // Particle movement
      particlesRef.current.forEach((particle) => {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.life -= delta;
        particle.vx *= 0.98;
        particle.vy *= 0.98;
      });

      particlesRef.current = particlesRef.current.filter(
        (particle) => particle.life > 0
      );

      setHealth(Math.max(0, player.health));
      setShield(player.shield);
      setRapidActive(time < rapidFireUntilRef.current);

      // Draw background
      ctx.save();

      if (shakeRef.current > 0) {
        ctx.translate(
          (Math.random() - 0.5) * shakeRef.current,
          (Math.random() - 0.5) * shakeRef.current
        );

        shakeRef.current = Math.max(
          0,
          shakeRef.current - 35 * delta
        );
      }

      ctx.fillStyle = "#050816";
      ctx.fillRect(-10, -10, WIDTH + 20, HEIGHT + 20);

      // Nebula glow
      const nebula = ctx.createRadialGradient(
        WIDTH * 0.5,
        HEIGHT * 0.4,
        10,
        WIDTH * 0.5,
        HEIGHT * 0.4,
        450
      );

      nebula.addColorStop(0, "rgba(91, 33, 182, 0.17)");
      nebula.addColorStop(0.5, "rgba(30, 64, 175, 0.08)");
      nebula.addColorStop(1, "rgba(5, 8, 22, 0)");

      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Animated stars
      starsRef.current.forEach((star) => {
        star.y += star.speed * delta;

        if (star.y > HEIGHT) {
          star.y = 0;
          star.x = Math.random() * WIDTH;
        }

        ctx.fillStyle = "#dbeafe";
        ctx.globalAlpha =
          star.alpha * (0.7 + Math.sin(time / 400 + star.x) * 0.3);

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalAlpha = 1;

      // Asteroids
      asteroidsRef.current.forEach((asteroid) => {
        ctx.save();
        ctx.translate(asteroid.x, asteroid.y);
        ctx.rotate(asteroid.rotation);

        ctx.fillStyle = "#777b8d";
        ctx.strokeStyle = "#c3c6d5";
        ctx.lineWidth = 2;

        ctx.beginPath();

        for (let index = 0; index < 8; index += 1) {
          const angle = (index / 8) * Math.PI * 2;
          const radius =
            asteroid.size * (index % 2 === 0 ? 0.5 : 0.38);

          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;

          if (index === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Enemies
      enemiesRef.current.forEach((enemy) => {
        ctx.save();
        ctx.translate(enemy.x, enemy.y);

        const enemyColor =
          enemy.type === "boss"
            ? "#a855f7"
            : enemy.type === "heavy"
              ? "#f97316"
              : enemy.type === "fast"
                ? "#f43f5e"
                : "#ef4444";

        ctx.fillStyle = enemyColor;
        ctx.shadowBlur = enemy.type === "boss" ? 25 : 14;
        ctx.shadowColor = enemyColor;

        ctx.beginPath();
        ctx.moveTo(0, enemy.size / 2);
        ctx.lineTo(-enemy.size / 2, -enemy.size / 2);
        ctx.lineTo(0, -enemy.size / 4);
        ctx.lineTo(enemy.size / 2, -enemy.size / 2);
        ctx.closePath();
        ctx.fill();

        // Enemy cockpit
        ctx.fillStyle = "#fef2f2";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          enemy.type === "boss" ? 9 : 4,
          0,
          Math.PI * 2
        );
        ctx.fill();

        ctx.restore();

        // Enemy health bar
        if (enemy.type === "boss" || enemy.health < enemy.maxHealth) {
          const barWidth = enemy.type === "boss" ? 80 : 35;

          ctx.fillStyle = "#374151";
          ctx.fillRect(
            enemy.x - barWidth / 2,
            enemy.y - enemy.size / 2 - 10,
            barWidth,
            5
          );

          ctx.fillStyle =
            enemy.type === "boss" ? "#c084fc" : "#22c55e";

          ctx.fillRect(
            enemy.x - barWidth / 2,
            enemy.y - enemy.size / 2 - 10,
            barWidth * Math.max(0, enemy.health / enemy.maxHealth),
            5
          );
        }
      });

      // Bullets
      bulletsRef.current.forEach((bullet) => {
        const color =
          bullet.owner === "player" ? "#38bdf8" : "#fb7185";

        ctx.fillStyle = color;
        ctx.shadowBlur = 14;
        ctx.shadowColor = color;

        ctx.beginPath();
        ctx.arc(
          bullet.x,
          bullet.y,
          bullet.owner === "player" ? 4 : 5,
          0,
          Math.PI * 2
        );
        ctx.fill();

        ctx.shadowBlur = 0;
      });

      // Power-ups
      powerUpsRef.current.forEach((powerUp) => {
        const colors = {
          health: "#22c55e",
          shield: "#38bdf8",
          rapid: "#facc15",
          triple: "#c084fc",
        };

        const color = colors[powerUp.type];

        ctx.fillStyle = color;
        ctx.shadowBlur = 16;
        ctx.shadowColor = color;

        ctx.beginPath();
        ctx.arc(powerUp.x, powerUp.y, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#111827";
        ctx.font = "bold 13px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(
          powerUp.type === "health"
            ? "+"
            : powerUp.type === "shield"
              ? "S"
              : powerUp.type === "rapid"
                ? "R"
                : "T",
          powerUp.x,
          powerUp.y
        );
      });

      // Explosions and particles
      particlesRef.current.forEach((particle) => {
        ctx.globalAlpha = Math.max(
          0,
          particle.life / particle.maxLife
        );

        ctx.fillStyle = particle.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = particle.color;

        ctx.beginPath();
        ctx.arc(
          particle.x,
          particle.y,
          particle.size,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Player spaceship
      ctx.save();
      ctx.translate(player.x, player.y);

      if (time < invulnerableUntilRef.current) {
        ctx.globalAlpha = 0.5;
      }

      // Engine glow
      ctx.fillStyle = "#fb923c";
      ctx.shadowBlur = 22;
      ctx.shadowColor = "#f97316";

      ctx.beginPath();
      ctx.moveTo(-7, PLAYER_SIZE * 0.7);
      ctx.lineTo(0, PLAYER_SIZE + 18 + Math.random() * 8);
      ctx.lineTo(7, PLAYER_SIZE * 0.7);
      ctx.closePath();
      ctx.fill();

      // Ship body
      ctx.fillStyle = "#38bdf8";
      ctx.shadowBlur = 22;
      ctx.shadowColor = "#38bdf8";

      ctx.beginPath();
      ctx.moveTo(0, -PLAYER_SIZE);
      ctx.lineTo(-PLAYER_SIZE * 0.75, PLAYER_SIZE);
      ctx.lineTo(0, PLAYER_SIZE * 0.5);
      ctx.lineTo(PLAYER_SIZE * 0.75, PLAYER_SIZE);
      ctx.closePath();
      ctx.fill();

      // Cockpit
      ctx.fillStyle = "#e0f2fe";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.ellipse(0, -5, 5, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shield effect
      if (player.shield > 0) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 3;
        ctx.shadowBlur = 18;
        ctx.shadowColor = "#38bdf8";

        ctx.beginPath();
        ctx.arc(0, 0, PLAYER_SIZE + 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Triple Shot weapon glow
      if (weaponLevelRef.current >= 3) {
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 14;
        ctx.shadowColor = "#c084fc";

        ctx.beginPath();
        ctx.moveTo(-PLAYER_SIZE * 0.75, 5);
        ctx.lineTo(-PLAYER_SIZE * 0.95, -12);
        ctx.moveTo(PLAYER_SIZE * 0.75, 5);
        ctx.lineTo(PLAYER_SIZE * 0.95, -12);
        ctx.stroke();
      }

      ctx.restore();
      ctx.restore();

      // Game over if health reaches zero
      if (player.health <= 0) {
        endGame();
        return false;
      }

      return true;
    },
    [createExplosion, endGame, spawnEnemy, winGame]
  );

  // Game animation
  useEffect(() => {
    if (status !== "playing") return;

    let animationId = 0;

    const animate = (time: number) => {
      const shouldContinue = updateGame(time);

      if (shouldContinue) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animationId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationId);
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

      if (key === "escape") {
        setStatus((current) => {
          if (current === "playing") return "paused";
          if (current === "paused") return "playing";
          return current;
        });
        return;
      }

      keysRef.current.add(key);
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

  // Clear controls when game is not playing
  useEffect(() => {
    if (status !== "playing") {
      keysRef.current.clear();
    }
  }, [status]);

  const healthPercentage = Math.max(
    0,
    Math.min(100, health)
  );

  const killPercentage = Math.min(
    100,
    (kills / TARGET_KILLS) * 100
  );

  return (
    <div className="galaxy-page">
      <header className="galaxy-header">
        <button
          className="galaxy-back"
          type="button"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="galaxy-title">
          <h1>Galaxy Defender</h1>
          <p>Defend the galaxy. Survive the waves.</p>
        </div>

        <div className="galaxy-best">
          <Trophy size={18} />
          <div>
            <span>BEST SCORE</span>
            <strong>{bestScore}</strong>
          </div>
        </div>
      </header>

      <main className="galaxy-layout">
        <section className="galaxy-game-section">
          <div className="galaxy-stats">
            <div>
              <span>SCORE</span>
              <strong>{score}</strong>
            </div>

            <div>
              <span>KILLS</span>
              <strong>{kills}/{TARGET_KILLS}</strong>
            </div>

            <div>
              <span>WAVE</span>
              <strong>{wave}</strong>
            </div>

            <div>
              <span>SHIELD</span>
              <strong>{shield}</strong>
            </div>
          </div>

          <div className="galaxy-health">
            <div>
              <span>
                <Heart size={16} />
                SHIP HEALTH
              </span>
              <strong>{Math.ceil(health)}%</strong>
            </div>

            <div className="galaxy-health-track">
              <div
                className="galaxy-health-fill"
                style={{ width: `${healthPercentage}%` }}
              />
            </div>
          </div>

          <div className="galaxy-health">
            <div>
              <span>MISSION PROGRESS</span>
              <strong>{kills}/{TARGET_KILLS} KILLS</strong>
            </div>

            <div className="galaxy-health-track">
              <div
                className="galaxy-health-fill"
                style={{
                  width: `${killPercentage}%`,
                  background: "linear-gradient(90deg, #a855f7, #38bdf8)",
                }}
              />
            </div>
          </div>

          <div className="galaxy-canvas-wrap">
            <canvas
              ref={canvasRef}
              width={WIDTH}
              height={HEIGHT}
              className="galaxy-canvas"
            />

            {status !== "playing" && (
              <div className="galaxy-overlay">
                {status === "ready" && (
                  <>
                    <h2>🚀 Galaxy Defender</h2>
                    <p>Destroy 50 enemies to save the galaxy.</p>

                    <button onClick={startGame} type="button">
                      <Play size={18} />
                      Start Mission
                    </button>
                  </>
                )}

                {status === "paused" && (
                  <>
                    <h2>Game Paused</h2>
                    <p>Your galaxy is waiting for you.</p>

                    <button
                      onClick={() => setStatus("playing")}
                      type="button"
                    >
                      <Play size={18} />
                      Resume
                    </button>
                  </>
                )}

                {status === "over" && (
                  <>
                    <h2>Mission Failed</h2>
                    <p>Your spaceship was destroyed.</p>

                    <div className="galaxy-final-stats">
                      <div>
                        <span>FINAL SCORE</span>
                        <strong>{score}</strong>
                      </div>

                      <div>
                        <span>ENEMIES DESTROYED</span>
                        <strong>{kills}</strong>
                      </div>

                      <div>
                        <span>WAVE REACHED</span>
                        <strong>{wave}</strong>
                      </div>

                      <div>
                        <span>BEST SCORE</span>
                        <strong>{bestScore}</strong>
                      </div>
                    </div>

                    <button onClick={startGame} type="button">
                      <RotateCcw size={18} />
                      Play Again
                    </button>
                  </>
                )}

                {status === "won" && (
                  <>
                    <h2>🏆 Mission Completed!</h2>
                    <p>You destroyed 50 enemy spaceships and saved the galaxy!</p>

                    <div className="galaxy-final-stats">
                      <div>
                        <span>FINAL SCORE</span>
                        <strong>{score}</strong>
                      </div>

                      <div>
                        <span>ENEMIES DESTROYED</span>
                        <strong>{kills}</strong>
                      </div>

                      <div>
                        <span>WAVE REACHED</span>
                        <strong>{wave}</strong>
                      </div>

                      <div>
                        <span>BEST SCORE</span>
                        <strong>{bestScore}</strong>
                      </div>
                    </div>

                    <button onClick={startGame} type="button">
                      <RotateCcw size={18} />
                      Play Again
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="galaxy-actions">
            {status === "playing" && (
              <button
                onClick={() => setStatus("paused")}
                type="button"
              >
                <Pause size={17} />
                Pause
              </button>
            )}

            {status === "paused" && (
              <button
                onClick={() => setStatus("playing")}
                type="button"
              >
                <Play size={17} />
                Resume
              </button>
            )}

            {(status === "over" || status === "won") && (
              <button onClick={startGame} type="button">
                <RotateCcw size={17} />
                Restart
              </button>
            )}
          </div>
        </section>

        <aside className="galaxy-sidebar">
          <div className="galaxy-card">
            <h3>Mission Brief</h3>
            <p>
              Protect your galaxy from enemy spaceships. Destroy 50 enemies,
              dodge targeted enemy bullets, collect power-ups and complete
              your mission.
            </p>
          </div>

          <div className="galaxy-card">
            <h3>Controls</h3>

            <div className="galaxy-control">
              <span>Move spaceship</span>
              <strong>W A S D</strong>
            </div>

            <div className="galaxy-control">
              <span>Movement alternative</span>
              <strong>Arrow keys</strong>
            </div>

            <div className="galaxy-control">
              <span>Shoot</span>
              <strong>SPACE</strong>
            </div>

            <div className="galaxy-control">
              <span>Pause</span>
              <strong>ESC</strong>
            </div>
          </div>

          <div className="galaxy-card">
            <h3>
              <Shield size={17} />
              Power-ups
            </h3>

            <div className="galaxy-power">
              <span className="health-dot">+</span>
              <div>
                <strong>Health</strong>
                <p>Restore 25 health.</p>
              </div>
            </div>

            <div className="galaxy-power">
              <span className="shield-dot">S</span>
              <div>
                <strong>Shield</strong>
                <p>Absorb incoming damage.</p>
              </div>
            </div>

            <div className="galaxy-power">
              <span className="rapid-dot">R</span>
              <div>
                <strong>Rapid Fire</strong>
                <p>Shoot faster for 7 seconds.</p>
              </div>
            </div>

            <div className="galaxy-power">
              <span
                style={{
                  background: "#c084fc",
                  color: "#111827",
                }}
              >
                T
              </span>
              <div>
                <strong>Triple Shot</strong>
                <p>Fire 3 bullets for the rest of the mission.</p>
              </div>
            </div>
          </div>

          <div className="galaxy-card">
            <h3>Enemy Types</h3>

            <div className="galaxy-control">
              <span>Normal enemy</span>
              <strong>100 pts</strong>
            </div>

            <div className="galaxy-control">
              <span>Fast enemy</span>
              <strong>200 pts</strong>
            </div>

            <div className="galaxy-control">
              <span>Heavy enemy</span>
              <strong>300 pts</strong>
            </div>

            <div className="galaxy-control">
              <span>Boss enemy</span>
              <strong>1500 pts</strong>
            </div>
          </div>

          <div className="galaxy-card">
            <h3>Game Status</h3>

            <div className="galaxy-control">
              <span>Mode</span>
              <strong>Single Player</strong>
            </div>

            <div className="galaxy-control">
              <span>Victory target</span>
              <strong>50 Kills</strong>
            </div>

            <div className="galaxy-control">
              <span>Next boss</span>
              <strong>Every 5 waves</strong>
            </div>

            <div className="galaxy-control">
              <span>Rapid fire</span>
              <strong>{rapidActive ? "ACTIVE" : "READY"}</strong>
            </div>

            <div className="galaxy-control">
              <span>Weapon Level</span>
              <strong>
                {weaponLevel >= 3
                  ? "LEVEL 3 - TRIPLE"
                  : "LEVEL 1 - NORMAL"}
              </strong>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default GalaxyDefender;
