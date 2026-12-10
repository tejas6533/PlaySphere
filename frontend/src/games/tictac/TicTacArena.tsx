
import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  Cpu,
  Brain,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { saveGameResult } from "../../api/games";
import "./TicTacArena.css";

type Player = "X" | "O";
type Mode = "single" | "two";
type SaveStatus = "idle" | "saving" | "saved" | "error";

const winningCombinations = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

// Check winner
function getWinner(board: (Player | null)[]): Player | null {
  for (const combination of winningCombinations) {
    const [a, b, c] = combination;

    if (
      board[a] &&
      board[a] === board[b] &&
      board[a] === board[c]
    ) {
      return board[a];
    }
  }

  return null;
}

// Get available cells
function getEmptyCells(board: (Player | null)[]): number[] {
  return board
    .map((cell, index) => (cell === null ? index : -1))
    .filter((index) => index !== -1);
}

// Minimax algorithm
function minimax(
  board: (Player | null)[],
  depth: number,
  isMaximizing: boolean
): number {
  const winner = getWinner(board);

  if (winner === "O") {
    return 10 - depth;
  }

  if (winner === "X") {
    return -10 + depth;
  }

  const emptyCells = getEmptyCells(board);

  if (emptyCells.length === 0) {
    return 0;
  }

  if (isMaximizing) {
    let bestScore = -Infinity;

    for (const index of emptyCells) {
      const newBoard = [...board];
      newBoard[index] = "O";

      const score = minimax(newBoard, depth + 1, false);
      bestScore = Math.max(bestScore, score);
    }

    return bestScore;
  }

  let bestScore = Infinity;

  for (const index of emptyCells) {
    const newBoard = [...board];
    newBoard[index] = "X";

    const score = minimax(newBoard, depth + 1, true);
    bestScore = Math.min(bestScore, score);
  }

  return bestScore;
}

// Find the best AI move
function getBestAIMove(board: (Player | null)[]): number {
  const emptyCells = getEmptyCells(board);

  let bestScore = -Infinity;
  let bestMove = emptyCells[0];

  for (const index of emptyCells) {
    const newBoard = [...board];
    newBoard[index] = "O";

    const score = minimax(newBoard, 0, false);

    if (score > bestScore) {
      bestScore = score;
      bestMove = index;
    }
  }

  return bestMove;
}

function TicTacArena() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<Mode>("single");

  const [board, setBoard] = useState<(Player | null)[]>(
    Array(9).fill(null)
  );

  const [turn, setTurn] = useState<Player>("X");

  const [scores, setScores] = useState({
    X: 0,
    O: 0,
    draws: 0,
  });

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const startTimeRef = useRef<number>(0);
  const endTimeRef = useRef<number>(0);
  const savedAttemptRef = useRef(false);

  const winner = getWinner(board);

  const isDraw =
    !winner && board.every((cell) => cell !== null);

  const gameOver = Boolean(winner) || isDraw;

  // Update scoreboard
  const updateScore = (result: Player | "draw") => {
    setScores((previous) => {
      if (result === "draw") {
        return {
          ...previous,
          draws: previous.draws + 1,
        };
      }

      return {
        ...previous,
        [result]: previous[result] + 1,
      };
    });
  };

  // Save completed game to backend
  useEffect(() => {
    if (!gameOver || savedAttemptRef.current) {
      return;
    }

    savedAttemptRef.current = true;
    setSaveStatus("saving");

    const duration =
      startTimeRef.current && endTimeRef.current
        ? Math.max(
            0,
            Math.floor(
              (endTimeRef.current - startTimeRef.current) / 1000
            )
          )
        : 0;

    const result = isDraw
      ? "DRAW"
      : winner === "X"
        ? "WIN"
        : "LOSS";

    // Result is recorded from Player X's perspective.
    const score = result === "WIN" ? 1 : 0;

    const saveResult = async () => {
      try {
        await saveGameResult({
          game_name: "TicTac Arena",
          score,
          result,
          duration_seconds: duration,
        });

        setSaveStatus("saved");
      } catch (error) {
        console.error("Failed to save TicTac Arena result:", error);
        setSaveStatus("error");
      }
    };

    void saveResult();
  }, [gameOver, winner, isDraw]);

  // Handle player move
  const handleMove = (
    index: number,
    event: MouseEvent<HTMLButtonElement>
  ) => {
    if (gameOver || board[index]) {
      return;
    }

    // Start timer on the first move
    if (startTimeRef.current === 0) {
      startTimeRef.current = event.timeStamp;
    }

    // Player makes a move
    const updatedBoard = [...board];
    updatedBoard[index] = turn;

    setBoard(updatedBoard);

    // Check player win
    const currentWinner = getWinner(updatedBoard);

    if (currentWinner) {
      endTimeRef.current = event.timeStamp;
      updateScore(currentWinner);
      return;
    }

    // Check draw
    if (updatedBoard.every((cell) => cell !== null)) {
      endTimeRef.current = event.timeStamp;
      updateScore("draw");
      return;
    }

    // Single Player: AI makes its move
    if (mode === "single") {
      const aiMove = getBestAIMove(updatedBoard);

      const aiBoard = [...updatedBoard];
      aiBoard[aiMove] = "O";

      setBoard(aiBoard);

      // Check AI win
      const aiWinner = getWinner(aiBoard);

      if (aiWinner) {
        endTimeRef.current = event.timeStamp;
        updateScore(aiWinner);
        return;
      }

      // Check AI draw
      if (aiBoard.every((cell) => cell !== null)) {
        endTimeRef.current = event.timeStamp;
        updateScore("draw");
      }

      setTurn("X");
    } else {
      // Two-player mode
      setTurn(turn === "X" ? "O" : "X");
    }
  };

  // Restart current game
  const restartGame = () => {
    setBoard(Array(9).fill(null));
    setTurn("X");

    startTimeRef.current = 0;
    endTimeRef.current = 0;
    savedAttemptRef.current = false;

    setSaveStatus("idle");
  };

  // Change game mode
  const changeMode = (newMode: Mode) => {
    setMode(newMode);
    setBoard(Array(9).fill(null));
    setTurn("X");

    startTimeRef.current = 0;
    endTimeRef.current = 0;
    savedAttemptRef.current = false;

    setSaveStatus("idle");

    setScores({
      X: 0,
      O: 0,
      draws: 0,
    });
  };

  // Game status
  const getStatusMessage = () => {
    if (winner) {
      if (mode === "single") {
        return winner === "X"
          ? "You Won! Amazing!"
          : "AI Won! Better Luck Next Time.";
      }

      return `Player ${winner} Wins!`;
    }

    if (isDraw) {
      return "It's a Draw!";
    }

    if (mode === "single") {
      return "Your Turn (X)";
    }

    return `Player ${turn}'s Turn`;
  };

  return (
    <div className="tictac-page">
      <div className="tictac-container">

        {/* Header */}
        <div className="tictac-header">
          <button
            className="tictac-back"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

          <div className="tictac-title">
            <span className="tictac-tag">
              PLAYSPHERE ORIGINAL
            </span>

            <h1>TicTac Arena</h1>

            <p>
              Challenge the AI. Think ahead. Prove your strategy.
            </p>
          </div>
        </div>

        {/* Game Mode */}
        <div className="mode-selector">
          <button
            className={
              mode === "single"
                ? "mode-btn active"
                : "mode-btn"
            }
            onClick={() => changeMode("single")}
          >
            <Cpu size={18} />
            Single Player
          </button>

          <button
            className={
              mode === "two"
                ? "mode-btn active"
                : "mode-btn"
            }
            onClick={() => changeMode("two")}
          >
            <Users size={18} />
            Two Players
          </button>
        </div>

        {/* AI Difficulty */}
        {mode === "single" && (
          <div className="ai-difficulty">
            <Brain size={18} />
            <span>AI Difficulty:</span>
            <strong>IMPOSSIBLE</strong>
          </div>
        )}

        {/* Scoreboard */}
        <div className="tictac-scores">
          <div className="score-card">
            <span className="score-symbol score-x">X</span>
            <p>
              {mode === "single" ? "You" : "Player X"}
            </p>
            <h2>{scores.X}</h2>
          </div>

          <div className="score-card draw-card">
            <span className="score-symbol">=</span>
            <p>Draws</p>
            <h2>{scores.draws}</h2>
          </div>

          <div className="score-card">
            <span className="score-symbol score-o">O</span>
            <p>
              {mode === "single" ? "Smart AI" : "Player O"}
            </p>
            <h2>{scores.O}</h2>
          </div>
        </div>

        {/* Game Board */}
        <div className="tictac-game-card">
          <div className="game-status">
            <div className="status-indicator" />
            <span>{getStatusMessage()}</span>
          </div>

          <div className="tictac-board">
            {board.map((cell, index) => (
              <button
                key={index}
                className={`tictac-cell ${
                  cell === "X"
                    ? "cell-x"
                    : cell === "O"
                      ? "cell-o"
                      : ""
                }`}
                onClick={(event) => handleMove(index, event)}
                disabled={Boolean(cell) || gameOver}
                aria-label={`Cell ${index + 1}: ${cell ?? "empty"}`}
              >
                {cell}
              </button>
            ))}
          </div>

          {/* Result */}
          {gameOver && (
            <div className="game-result">
              <Trophy size={22} />
              <span>{getStatusMessage()}</span>
            </div>
          )}

          {/* Save Status */}
          {gameOver && (
            <div className="tictac-save-status">
              {saveStatus === "saving" && (
                <p>Saving game result...</p>
              )}

              {saveStatus === "saved" && (
                <p className="tictac-save-success">
                  ✓ Game result saved successfully!
                </p>
              )}

              {saveStatus === "error" && (
                <p className="tictac-save-error">
                  Unable to save result. Check your connection.
                </p>
              )}
            </div>
          )}

          {/* Restart */}
          <button
            className="restart-btn"
            onClick={restartGame}
          >
            <RotateCcw size={18} />
            Restart Game
          </button>
        </div>

        {/* Instructions */}
        <div className="tictac-instructions">
          <h3>How to Play</h3>

          <div className="instruction-list">
            <p>01. You play as X and the AI plays as O.</p>
            <p>02. The AI analyzes possible future moves.</p>
            <p>03. Match three symbols in a row to win.</p>
            <p>04. The AI blocks your winning combinations.</p>
          </div>
        </div>

      </div>
    </div>
  );
}

export default TicTacArena;
