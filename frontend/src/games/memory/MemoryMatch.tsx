
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Brain,
  Clock,
  RotateCcw,
  Trophy,
  Play,
  Sparkles,
} from "lucide-react";
import { saveGameResult } from "../../api/games";
import "./MemoryMatch.css";

type Difficulty = "Easy" | "Medium" | "Hard";

type Card = {
  id: number;
  symbol: string;
  isFlipped: boolean;
  isMatched: boolean;
};

type GameStatus = "ready" | "playing" | "won";
type SaveStatus = "idle" | "saving" | "saved" | "error";

const symbols = [
  "🎮", "🚀", "⭐", "🎯", "👾", "🎲",
  "🏆", "🔥", "💎", "🧩", "⚡", "🎧",
];

const difficultyPairs: Record<Difficulty, number> = {
  Easy: 6,
  Medium: 8,
  Hard: 12,
};

function createDeck(pairCount: number): Card[] {
  const selectedSymbols = symbols.slice(0, pairCount);

  return selectedSymbols.flatMap((symbol, index) => [
    {
      id: index * 2,
      symbol,
      isFlipped: false,
      isMatched: false,
    },
    {
      id: index * 2 + 1,
      symbol,
      isFlipped: false,
      isMatched: false,
    },
  ]);
}

function shuffleDeck(cards: Card[]): Card[] {
  const shuffled = [...cards];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[i],
    ];
  }

  return shuffled;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}

function MemoryMatch() {
  const navigate = useNavigate();

  const [difficulty, setDifficulty] = useState<Difficulty>("Easy");
  const [cards, setCards] = useState<Card[]>(() =>
    createDeck(difficultyPairs.Easy)
  );
  const [status, setStatus] = useState<GameStatus>("ready");
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [locked, setLocked] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const savedAttemptRef = useRef(false);

  const totalPairs = difficultyPairs[difficulty];

  const gridColumns =
    difficulty === "Easy" ? 4 : difficulty === "Medium" ? 4 : 6;

  // Game timer
  useEffect(() => {
    if (status !== "playing") {
      return;
    }

    const timer = window.setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [status]);

  // Save completed game to backend
  useEffect(() => {
    if (status !== "won" || savedAttemptRef.current) {
      return;
    }

    savedAttemptRef.current = true;

    const saveResult = async () => {
      setSaveStatus("saving");

      try {
        await saveGameResult({
          game_name: "Memory Match",
          score: matches,
          result: "WIN",
          duration_seconds: seconds,
        });

        setSaveStatus("saved");
      } catch {
        console.error("Failed to save Memory Match result.");
        setSaveStatus("error");
      }
    };

    saveResult();
  }, [status, matches, seconds]);

  // Start or restart game
  const startGame = (
    selectedDifficulty: Difficulty = difficulty
  ) => {
    const newDeck = createDeck(difficultyPairs[selectedDifficulty]);

    setDifficulty(selectedDifficulty);
    setCards(shuffleDeck(newDeck));
    setSelectedCards([]);
    setMoves(0);
    setMatches(0);
    setSeconds(0);
    setLocked(false);
    setSaveStatus("idle");
    savedAttemptRef.current = false;
    setStatus("playing");
  };

  // Handle card selection
  const handleCardClick = (cardId: number) => {
    if (status !== "playing" || locked) {
      return;
    }

    const clickedCard = cards.find((card) => card.id === cardId);

    if (
      !clickedCard ||
      clickedCard.isFlipped ||
      clickedCard.isMatched
    ) {
      return;
    }

    const updatedCards = cards.map((card) =>
      card.id === cardId
        ? { ...card, isFlipped: true }
        : card
    );

    setCards(updatedCards);

    if (selectedCards.length === 0) {
      setSelectedCards([cardId]);
      return;
    }

    const firstCardId = selectedCards[0];

    const firstCard = updatedCards.find(
      (card) => card.id === firstCardId
    );

    setMoves((previous) => previous + 1);
    setSelectedCards([]);
    setLocked(true);

    // Matching cards
    if (firstCard && firstCard.symbol === clickedCard.symbol) {
      const matchedCards = updatedCards.map((card) =>
        card.id === firstCardId || card.id === cardId
          ? { ...card, isMatched: true }
          : card
      );

      const nextMatches = matches + 1;

      setCards(matchedCards);
      setMatches(nextMatches);
      setLocked(false);

      if (nextMatches === totalPairs) {
        setStatus("won");
      }

      return;
    }

    // Non-matching cards
    window.setTimeout(() => {
      setCards((previousCards) =>
        previousCards.map((card) =>
          card.id === firstCardId || card.id === cardId
            ? { ...card, isFlipped: false }
            : card
        )
      );

      setLocked(false);
    }, 850);
  };

  // Change difficulty
  const handleDifficultyChange = (level: Difficulty) => {
    setDifficulty(level);
    setCards(createDeck(difficultyPairs[level]));
    setSelectedCards([]);
    setMoves(0);
    setMatches(0);
    setSeconds(0);
    setLocked(false);
    setSaveStatus("idle");
    savedAttemptRef.current = false;
    setStatus("ready");
  };

  const progress = Math.round((matches / totalPairs) * 100);

  return (
    <div className="memory-page">
      <div className="memory-container">

        {/* Header */}
        <header className="memory-header">
          <button
            className="memory-back-button"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={19} />
            Dashboard
          </button>

          <div className="memory-brand">
            <Brain size={25} />
            <span>PlaySphere</span>
          </div>
        </header>

        {/* Game Heading */}
        <section className="memory-heading">
          <div className="memory-heading-icon">
            <Brain size={30} />
          </div>

          <span className="memory-eyebrow">
            PUZZLE CHALLENGE
          </span>

          <h1>Memory Match</h1>

          <p>
            Flip the cards, find matching pairs, and test your memory!
          </p>
        </section>

        {/* Difficulty */}
        <section className="memory-difficulty">
          <span>DIFFICULTY</span>

          <div className="difficulty-options">
            {(["Easy", "Medium", "Hard"] as Difficulty[]).map(
              (level) => (
                <button
                  key={level}
                  className={difficulty === level ? "selected" : ""}
                  onClick={() => handleDifficultyChange(level)}
                >
                  {level}
                </button>
              )
            )}
          </div>
        </section>

        {/* Game Stats */}
        <section className="memory-stats">
          <div className="memory-stat-card">
            <div className="memory-stat-icon purple">
              <RotateCcw size={20} />
            </div>

            <div>
              <span>MOVES</span>
              <strong>{moves}</strong>
            </div>
          </div>

          <div className="memory-stat-card">
            <div className="memory-stat-icon blue">
              <Clock size={20} />
            </div>

            <div>
              <span>TIME</span>
              <strong>{formatTime(seconds)}</strong>
            </div>
          </div>

          <div className="memory-stat-card">
            <div className="memory-stat-icon green">
              <Trophy size={20} />
            </div>

            <div>
              <span>MATCHES</span>
              <strong>{matches}/{totalPairs}</strong>
            </div>
          </div>
        </section>

        {/* Progress */}
        <section className="memory-progress-section">
          <div className="memory-progress-label">
            <span>Game Progress</span>
            <strong>{progress}%</strong>
          </div>

          <div className="memory-progress-track">
            <div
              className="memory-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </section>

        {/* Cards */}
        <section
          className={`memory-board ${difficulty.toLowerCase()}`}
          style={{
            gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))`,
          }}
        >
          {cards.map((card) => (
            <button
              key={card.id}
              className={`memory-card ${
                card.isFlipped || card.isMatched ? "flipped" : ""
              } ${card.isMatched ? "matched" : ""}`}
              onClick={() => handleCardClick(card.id)}
              disabled={
                status !== "playing" ||
                locked ||
                card.isFlipped ||
                card.isMatched
              }
              aria-label={
                card.isFlipped || card.isMatched
                  ? `Card ${card.symbol}`
                  : "Hidden card"
              }
            >
              <span className="memory-card-inner">
                <span className="memory-card-front">?</span>
                <span className="memory-card-back">
                  {card.symbol}
                </span>
              </span>
            </button>
          ))}
        </section>

        {/* Ready / Win Message */}
        {status !== "playing" && (
          <section className="memory-overlay">
            <div className="memory-overlay-icon">
              {status === "won" ? (
                <Trophy size={34} />
              ) : (
                <Sparkles size={34} />
              )}
            </div>

            <h2>
              {status === "won"
                ? "Amazing! You Won!"
                : "Ready to Play?"}
            </h2>

            <p>
              {status === "won"
                ? `You matched all ${totalPairs} pairs in ${moves} moves and ${formatTime(seconds)}!`
                : "Start the game and find all matching pairs."}
            </p>

            {status === "won" && (
              <div className="memory-save-status">
                {saveStatus === "saving" && (
                  <span className="memory-save-pending">
                    Saving your game result...
                  </span>
                )}

                {saveStatus === "saved" && (
                  <span className="memory-save-success">
                    ✓ Game result saved to your history!
                  </span>
                )}

                {saveStatus === "error" && (
                  <span className="memory-save-error">
                    Could not save result. Please check your connection.
                  </span>
                )}
              </div>
            )}

            <button
              className="memory-start-button"
              onClick={() => startGame()}
            >
              {status === "won" ? (
                <>
                  <RotateCcw size={18} />
                  Play Again
                </>
              ) : (
                <>
                  <Play size={18} />
                  Start Game
                </>
              )}
            </button>
          </section>
        )}

        {/* Instructions */}
        <section className="memory-instructions">
          <h3>How to Play</h3>

          <div className="memory-instruction-list">
            <p>
              <span>01</span> Select your difficulty level.
            </p>

            <p>
              <span>02</span> Click two cards to reveal their symbols.
            </p>

            <p>
              <span>03</span> Find all matching pairs to win.
            </p>
          </div>
        </section>

        <footer className="memory-footer">
          © 2026 PlaySphere. Play. Compete. Win.
        </footer>

      </div>
    </div>
  );
}

export default MemoryMatch;
