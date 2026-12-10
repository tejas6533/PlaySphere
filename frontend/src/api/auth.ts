
import api from "./client";

import type {
  RegisterData,
  LoginData,
  AuthResponse,
  User,
  UpdateProfileData,
} from "../types/auth";

export const registerUser = async (data: RegisterData) => {
  const response = await api.post("/auth/register/", data);
  return response.data;
};

export const loginUser = async (
  data: LoginData
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(
    "/auth/login/",
    data
  );

  localStorage.setItem("access_token", response.data.access);
  localStorage.setItem("refresh_token", response.data.refresh);

  return response.data;
};

export const getProfile = async (): Promise<User> => {
  const response = await api.get<{
    status: string;
    user: User;
  }>("/auth/profile/");

  return response.data.user;
};

export const updateProfile = async (
  data: UpdateProfileData
): Promise<User> => {
  const formData = new FormData();

  if (data.username !== undefined) {
    formData.append("username", data.username);
  }

  if (data.email !== undefined) {
    formData.append("email", data.email);
  }

  if (data.first_name !== undefined) {
    formData.append("first_name", data.first_name);
  }

  if (data.last_name !== undefined) {
    formData.append("last_name", data.last_name);
  }

  if (data.bio !== undefined) {
    formData.append("bio", data.bio);
  }

  if (data.avatar) {
    formData.append("avatar", data.avatar);
  }

  const response = await api.patch<{
    status: string;
    message: string;
    user: User;
  }>("/auth/profile/", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data.user;
};

export const logoutUser = (): void => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
};
