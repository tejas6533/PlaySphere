
export interface RegisterData {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
}

export interface LoginData {
  username: string;
  password: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  date_joined: string;
  avatar: string | null;
  bio: string;
}

export interface UpdateProfileData {
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  bio?: string;
  avatar?: File | null;
}
