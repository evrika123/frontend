import { apiClient } from './client';
import type { UserSession } from '../types/booking';

export const loginWithEmail = async (email: string, password: string): Promise<UserSession> => {
  const response = await apiClient.post<UserSession>('/auth/login', { email, password });
  return response.data;
};

