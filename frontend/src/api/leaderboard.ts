
import api from "./client";

// Available leaderboard game filters
export type LeaderboardGame =
  | "all"
  | "TicTac Arena"
  | "Snake Rush"
  | "Memory Match"
  | "Quiz Battle"
  | "Speed Racer"
  | "Robot Arena"
  | "Galaxy Defender";

// Individual player information
export interface LeaderboardPlayer {
  rank: number;
  user_id: number;
  username: string;
  total_games: number;
  total_wins: number;
  total_losses: number;
  total_draws: number;
  win_rate: number;
}

// Complete leaderboard API response
export interface LeaderboardResponse {
  game: string;
  total_players: number;
  my_rank: LeaderboardPlayer | null;
  players: LeaderboardPlayer[];
}

// Get leaderboard data
export const getLeaderboard = async (
  game: LeaderboardGame = "all"
): Promise<LeaderboardResponse> => {
  const response = await api.get<LeaderboardResponse>(
    "/leaderboard/",
    {
      params: {
        game: game,
      },
    }
  );

  return response.data;
};
