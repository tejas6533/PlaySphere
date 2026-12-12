
import api from "./client";

export type GameName =
  | "TicTac Arena"
  | "Snake Rush"
  | "Memory Match"
  | "Quiz Battle"
  | "Speed Racer"
  | "Robot Arena"
  | "Galaxy Defender";

export type GameResultType = "WIN" | "LOSS" | "DRAW";

export interface GameResult {
  id: number;
  game_name: GameName;
  score: number;
  result: GameResultType;
  duration_seconds: number;
  played_at: string;
}

export interface SaveGameResult {
  game_name: GameName;
  score: number;
  result: GameResultType;
  duration_seconds: number;
}

export interface PlayerStats {
  total_games: number;
  total_wins: number;
  total_losses: number;
  total_draws: number;
  win_streak: number;
}

export const saveGameResult = async (
  data: SaveGameResult
): Promise<GameResult> => {
  const response = await api.post<GameResult>(
    "/games/results/",
    data
  );

  return response.data;
};

export const getGameHistory = async (): Promise<GameResult[]> => {
  const response = await api.get<GameResult[]>("/games/results/");
  return response.data;
};

export const getPlayerStats = async (): Promise<PlayerStats> => {
  const response = await api.get<PlayerStats>("/games/stats/");
  return response.data;
};
