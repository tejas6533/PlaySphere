
import api from "./client";

export interface HealthResponse {
  status: string;
  message: string;
  database: string;
}

export const checkBackend = async (): Promise<HealthResponse> => {
  const response = await api.get<HealthResponse>("/health/");
  return response.data;
};
