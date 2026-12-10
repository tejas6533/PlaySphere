
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Trophy,
  Clock,
  Zap,
  RotateCcw,
  CheckCircle,
  XCircle,
  Play,
  Brain,
} from "lucide-react";
import { saveGameResult } from "../../api/games";
import "./QuizBattle.css";

type Difficulty = "Easy" | "Medium" | "Hard";

type Question = {
  question: string;
  options: string[];
  answer: string;
  category: string;
};

type GameStatus = "ready" | "playing" | "finished";

type SaveStatus = "idle" | "saving" | "saved" | "error";

const questions: Record<Difficulty, Question[]> = {
  Easy: [
    {
      question: "Which language is used to build web page structure?",
      options: ["Python", "HTML", "Java", "C++"],
      answer: "HTML",
      category: "Technology",
    },
    {
      question: "How many days are there in a week?",
      options: ["5", "6", "7", "8"],
      answer: "7",
      category: "General Knowledge",
    },
    {
      question: "Which planet is known as the Red Planet?",
      options: ["Earth", "Mars", "Venus", "Jupiter"],
      answer: "Mars",
      category: "Science",
    },
    {
      question: "What is the capital of India?",
      options: ["Mumbai", "Delhi", "Pune", "Chennai"],
      answer: "Delhi",
      category: "Geography",
    },
    {
      question: "Which animal is known as the King of the Jungle?",
      options: ["Tiger", "Elephant", "Lion", "Leopard"],
      answer: "Lion",
      category: "General Knowledge",
    },
  ],

  Medium: [
    {
      question: "Which company developed the React library?",
      options: ["Google", "Meta", "Microsoft", "Amazon"],
      answer: "Meta",
      category: "Technology",
    },
    {
      question: "What does CPU stand for?",
      options: [
        "Central Processing Unit",
        "Computer Personal Unit",
        "Central Program Utility",
        "Control Processing User",
      ],
      answer: "Central Processing Unit",
      category: "Technology",
    },
    {
      question: "Which is the largest ocean in the world?",
      options: ["Atlantic", "Indian", "Arctic", "Pacific"],
      answer: "Pacific",
      category: "Geography",
    },
    {
      question: "What is the chemical symbol for Gold?",
      options: ["Ag", "Au", "Fe", "Go"],
      answer: "Au",
      category: "Science",
    },
    {
      question: "Which data structure follows FIFO?",
      options: ["Stack", "Queue", "Tree", "Graph"],
      answer: "Queue",
      category: "Programming",
    },
  ],

  Hard: [
    {
      question:
        "Which algorithm is used for shortest paths with non-negative edge weights?",
      options: ["Bubble Sort", "Dijkstra", "Merge Sort", "DFS"],
      answer: "Dijkstra",
      category: "Computer Science",
    },
    {
      question: "What is the time complexity of binary search?",
      options: ["O(n)", "O(n²)", "O(log n)", "O(1)"],
      answer: "O(log n)",
      category: "Programming",
    },
    {
      question: "Which protocol provides secure web communication?",
      options: ["HTTP", "FTP", "HTTPS", "SMTP"],
      answer: "HTTPS",
      category: "Networking",
    },
    {
      question: "Which normal form removes transitive dependencies?",
      options: ["1NF", "2NF", "3NF", "4NF"],
      answer: "3NF",
      category: "Database",
    },
    {
      question: "Which traversal uses a queue in a graph?",
      options: ["DFS", "BFS", "Inorder", "Postorder"],
      answer: "BFS",
      category: "Computer Science",
    },
  ],
};

function shuffleQuestions(items: Question[]): Question[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[i],
    ];
  }

  return shuffled;
}

function QuizBattle() {
  const navigate = useNavigate();

  const [difficulty, setDifficulty] = useState<Difficulty>("Easy");
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [status, setStatus] = useState<GameStatus>("ready");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const startTimeRef = useRef<number>(0);
  const savedAttemptRef = useRef(false);

  const currentQuestion = quizQuestions[currentIndex];
  const totalQuestions = quizQuestions.length;

  const progress =
    totalQuestions > 0
      ? ((currentIndex + (selectedAnswer !== null ? 1 : 0)) /
          totalQuestions) *
        100
      : 0;

  // Quiz timer
  useEffect(() => {
    if (status !== "playing" || selectedAnswer !== null) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (timeLeft <= 1) {
        setTimeLeft(0);
        setSelectedAnswer("");
      } else {
        setTimeLeft((previous) => previous - 1);
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [status, timeLeft, selectedAnswer]);

  // Start quiz
  const startQuiz = (level: Difficulty = difficulty) => {
    setDifficulty(level);
    setQuizQuestions(shuffleQuestions(questions[level]));
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setTimeLeft(15);
    setSaveStatus("idle");

    startTimeRef.current = Date.now();
    savedAttemptRef.current = false;

    setStatus("playing");
  };

  // Handle answer
  const handleAnswer = (answer: string) => {
    if (selectedAnswer !== null || !currentQuestion) {
      return;
    }

    setSelectedAnswer(answer);

    if (answer === currentQuestion.answer) {
      setScore((previous) => previous + 1);
    }
  };

  // Next question and save result
  const nextQuestion = async () => {
    if (currentIndex + 1 >= totalQuestions) {
      setStatus("finished");

      if (savedAttemptRef.current) {
        return;
      }

      savedAttemptRef.current = true;
      setSaveStatus("saving");

      const duration = Math.floor(
        (Date.now() - startTimeRef.current) / 1000
      );

      try {
        await saveGameResult({
          game_name: "Quiz Battle",
          score: score,
          result: score >= 3 ? "WIN" : "LOSS",
          duration_seconds: duration,
        });

        setSaveStatus("saved");
      } catch (error) {
        console.error("Failed to save Quiz Battle result:", error);
        setSaveStatus("error");
      }

      return;
    }

    setCurrentIndex((previous) => previous + 1);
    setSelectedAnswer(null);
    setTimeLeft(15);
  };

  // Change difficulty
  const changeDifficulty = (level: Difficulty) => {
    setDifficulty(level);
    setQuizQuestions([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setTimeLeft(15);
    setSaveStatus("idle");
    setStatus("ready");
  };

  // Result message
  const getResultMessage = () => {
    const percentage =
      totalQuestions > 0 ? (score / totalQuestions) * 100 : 0;

    if (percentage === 100) {
      return "Perfect Score! You're a Quiz Master!";
    }

    if (percentage >= 60) {
      return "Great Job! Keep it up!";
    }

    if (percentage >= 40) {
      return "Good Try! Practice makes perfect!";
    }

    return "Keep Learning and Try Again!";
  };

  return (
    <div className="quiz-page">
      <div className="quiz-container">

        {/* Header */}
        <header className="quiz-header">
          <button
            className="quiz-back-button"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={19} />
            Dashboard
          </button>

          <div className="quiz-brand">
            <Zap size={24} />
            <span>PlaySphere</span>
          </div>
        </header>

        {/* Heading */}
        <section className="quiz-heading">
          <div className="quiz-heading-icon">
            <Brain size={31} />
          </div>

          <span>TEST YOUR KNOWLEDGE</span>
          <h1>Quiz Battle</h1>
          <p>Think fast, choose wisely, and earn your victory!</p>
        </section>

        {/* Difficulty */}
        {status === "ready" && (
          <section className="quiz-difficulty">
            <h3>Select Difficulty</h3>

            <div className="quiz-levels">
              {(["Easy", "Medium", "Hard"] as Difficulty[]).map((level) => (
                <button
                  key={level}
                  className={difficulty === level ? "active" : ""}
                  onClick={() => changeDifficulty(level)}
                >
                  {level}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Ready Screen */}
        {status === "ready" && (
          <section className="quiz-start-card">
            <div className="quiz-start-icon">
              <Play size={30} />
            </div>

            <h2>Are You Ready?</h2>

            <p>
              Answer 5 questions and test your knowledge.
              You have 15 seconds for each question.
            </p>

            <div className="quiz-info">
              <div>
                <strong>05</strong>
                <span>Questions</span>
              </div>

              <div>
                <strong>15s</strong>
                <span>Per Question</span>
              </div>

              <div>
                <strong>+1</strong>
                <span>Correct Answer</span>
              </div>
            </div>

            <button
              className="quiz-primary-button"
              onClick={() => startQuiz()}
            >
              Start Quiz <Play size={17} />
            </button>
          </section>
        )}

        {/* Playing Screen */}
        {status === "playing" && currentQuestion && (
          <section className="quiz-game-card">

            <div className="quiz-game-top">
              <span>
                QUESTION {currentIndex + 1} / {totalQuestions}
              </span>

              <div className={`quiz-timer ${timeLeft <= 5 ? "urgent" : ""}`}>
                <Clock size={17} />
                {timeLeft}s
              </div>
            </div>

            <div className="quiz-progress-track">
              <div
                className="quiz-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="quiz-question-info">
              {currentQuestion.category}
            </div>

            <h2 className="quiz-question">
              {currentQuestion.question}
            </h2>

            <div className="quiz-options">
              {currentQuestion.options.map((option, index) => {
                const isCorrect = option === currentQuestion.answer;
                const isSelected = option === selectedAnswer;

                let className = "quiz-option";

                if (selectedAnswer !== null) {
                  if (isCorrect) {
                    className += " correct";
                  } else if (isSelected) {
                    className += " incorrect";
                  }
                }

                return (
                  <button
                    key={option}
                    className={className}
                    onClick={() => handleAnswer(option)}
                    disabled={selectedAnswer !== null}
                  >
                    <span className="quiz-option-letter">
                      {String.fromCharCode(65 + index)}
                    </span>

                    <span>{option}</span>

                    {selectedAnswer !== null && isCorrect && (
                      <CheckCircle size={19} />
                    )}

                    {selectedAnswer !== null && isSelected && !isCorrect && (
                      <XCircle size={19} />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedAnswer !== null && (
              <div className="quiz-feedback">
                <p>
                  {selectedAnswer === currentQuestion.answer
                    ? "Correct answer! Well done."
                    : selectedAnswer === ""
                      ? `Time is up! Correct answer: ${currentQuestion.answer}`
                      : `Incorrect! Correct answer: ${currentQuestion.answer}`}
                </p>

                <button
                  className="quiz-primary-button"
                  onClick={nextQuestion}
                >
                  {currentIndex === totalQuestions - 1
                    ? "View Results"
                    : "Next Question"}

                  <ArrowLeft className="quiz-next-icon" size={17} />
                </button>
              </div>
            )}

            <div className="quiz-live-score">
              <Trophy size={17} />
              Current Score: <strong>{score}</strong>
            </div>

          </section>
        )}

        {/* Results Screen */}
        {status === "finished" && (
          <section className="quiz-result-card">
            <div className="quiz-result-icon">
              <Trophy size={38} />
            </div>

            <span>QUIZ COMPLETED</span>

            <h2>{getResultMessage()}</h2>

            <div className="quiz-final-score">
              <strong>
                {score}/{totalQuestions}
              </strong>

              <span>Your Final Score</span>
            </div>

            <p>
              You answered {score} questions correctly out of {totalQuestions}.
            </p>

            {/* Backend Save Status */}
            <div className="quiz-save-status">
              {saveStatus === "saving" && (
                <p>Saving your result...</p>
              )}

              {saveStatus === "saved" && (
                <p className="save-success">
                  ✓ Your game result has been saved successfully!
                </p>
              )}

              {saveStatus === "error" && (
                <p className="save-error">
                  Unable to save your result. Please check your connection.
                </p>
              )}
            </div>

            <div className="quiz-result-actions">
              <button
                className="quiz-primary-button"
                onClick={() => startQuiz()}
              >
                <RotateCcw size={17} />
                Play Again
              </button>

              <button
                className="quiz-secondary-button"
                onClick={() => navigate("/dashboard")}
              >
                Dashboard
              </button>
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="quiz-footer">
          © 2026 PlaySphere. Play. Compete. Win.
        </footer>

      </div>
    </div>
  );
}

export default QuizBattle;
