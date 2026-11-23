import { apiClient } from './client';
import type { UserSession } from '../types/booking';

export const loginWithEmail = async (email: string): Promise<UserSession> => {
  const response = await apiClient.post<UserSession>('/auth/login', { email });
  return response.data;
};

