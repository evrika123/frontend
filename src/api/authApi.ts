import axios from 'axios';
import type { UserSession } from '../types/booking';

const API_BASE = 'http://localhost:5000/api/v1/auth';

export const fetchUsersFromDb = async (): Promise<UserSession[]> => {
  const response = await axios.get(`${API_BASE}/users`);
  return response.data;
};

export const loginWithEmail = async (email: string): Promise<UserSession> => {
  const response = await axios.post(`${API_BASE}/login`, { email });
  return response.data;
};

