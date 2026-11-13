import axios from 'axios';
import type { Facility } from '../types/facility';

const API_BASE = 'http://localhost:5000/api/v1/facilities';

export const fetchFacilities = async (): Promise<Facility[]> => {
  const response = await axios.get(API_BASE);
  return response.data;
};

export const createFacility = async (
  data: Omit<Facility, 'id' | 'createdAt'>
): Promise<Facility> => {
  const response = await axios.post(API_BASE, data);
  return response.data;
};

export const updateFacility = async (
  id: string,
  data: Partial<Omit<Facility, 'id' | 'createdAt'>>
): Promise<Facility> => {
  const response = await axios.put(`${API_BASE}/${id}`, data);
  return response.data;
};

export const deleteFacility = async (id: string): Promise<void> => {
  await axios.delete(`${API_BASE}/${id}`);
};
