import { apiClient } from './client';
import type { Facility } from '../types/facility';

export const fetchFacilities = async (): Promise<Facility[]> => {
  const response = await apiClient.get<Facility[]>('/facilities');
  return response.data;
};

export const createFacility = async (
  data: Omit<Facility, 'id' | 'createdAt'>
): Promise<Facility> => {
  const response = await apiClient.post<Facility>('/facilities', data);
  return response.data;
};

export const updateFacility = async (
  id: string,
  data: Partial<Omit<Facility, 'id' | 'createdAt'>>
): Promise<Facility> => {
  const response = await apiClient.put<Facility>(`/facilities/${id}`, data);
  return response.data;
};

export const deleteFacility = async (id: string): Promise<void> => {
  await apiClient.delete(`/facilities/${id}`);
};

export interface FacilitySlot {
  id: string;
  dayIndex: number;
  startTime: string;
  endTime: string;
  bookingDate: string;
  capacity: number;
  bookedCount: number;
  waitlistCount: number;
  remaining: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'DIDACTIC_BLOCKED' | 'MAINTENANCE' | 'PAST';
  academicBlock: { id: string; courseName: string } | null;
  maintenanceBlock?: { id: string; reason: string } | null;
}

export const fetchFacilitySlots = async (
  facilityId: string,
  date: string,
): Promise<FacilitySlot[]> => {
  const response = await apiClient.get<FacilitySlot[]>(`/facilities/${facilityId}/slots`, {
    params: { date },
  });
  return response.data;
};

export const fetchFacilityWeeklySlots = async (
  facilityId: string,
  dates: string[],
): Promise<FacilitySlot[]> => {
  const response = await apiClient.get<FacilitySlot[]>(`/facilities/${facilityId}/weekly-slots`, {
    params: { dates: dates.join(',') },
  });
  return response.data;
};
