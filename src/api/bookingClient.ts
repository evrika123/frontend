import { apiClient } from './client';
import type {
  AcademicBlockRecord,
  BookingRecord,
  PenaltyRecord,
  StatsOverview,
  UserSession,
  WaitlistRecord,
} from '../types/booking';
import type { Facility } from '../types/facility';

export const getBookings = async (): Promise<BookingRecord[]> => {
  const response = await apiClient.get<BookingRecord[]>('/bookings/my');
  return response.data;
};

export const getWaitlistEntries = async (): Promise<WaitlistRecord[]> => {
  const response = await apiClient.get<WaitlistRecord[]>('/waitlist/my');
  return response.data;
};

export const getPenalties = async (): Promise<PenaltyRecord[]> => {
  const response = await apiClient.get<PenaltyRecord[]>('/penalties');
  return response.data;
};

export const getAcademicBlocks = async (): Promise<AcademicBlockRecord[]> => {
  const response = await apiClient.get<AcademicBlockRecord[]>('/academic-blocks');
  return response.data;
};

export const createBooking = async (
  user: UserSession,
  facility: Facility,
  dayIndex: number,
  hour: string,
  bookingDate: string,
): Promise<BookingRecord> => {
  if (user.role !== 'STUDENT') throw new Error('Doar studenții pot crea rezervări.');
  const response = await apiClient.post<BookingRecord>('/bookings', {
    facilityId: facility.id,
    dayIndex,
    hour,
    bookingDate,
  });
  return response.data;
};

export const joinWaitlist = async (
  user: UserSession,
  facility: Facility,
  dayIndex: number,
  hour: string,
  bookingDate: string,
): Promise<{ id: string; position: number; status: string }> => {
  if (user.role !== 'STUDENT') throw new Error('Doar studenții pot intra pe lista de așteptare.');
  const response = await apiClient.post<{ id: string; position: number; status: string }>('/waitlist', {
    facilityId: facility.id,
    dayIndex,
    hour,
    bookingDate,
  });
  return response.data;
};

export const cancelBooking = async (bookingId: string): Promise<void> => {
  await apiClient.patch(`/bookings/${bookingId}/cancel`);
};

export const checkInWithPin = async (pinCode: string): Promise<BookingRecord> => {
  const response = await apiClient.post<BookingRecord>('/bookings/check-in', {
    pinCode: pinCode.trim(),
  });
  return response.data;
};

export const checkInWithQr = async (qrPayload: string): Promise<BookingRecord> => {
  const response = await apiClient.post<BookingRecord>('/bookings/check-in', {
    qrPayload: qrPayload.trim(),
  });
  return response.data;
};

export const getStatsOverview = async (from?: string, to?: string): Promise<StatsOverview> => {
  const response = await apiClient.get<StatsOverview>('/stats/overview', {
    params: {
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    },
  });
  return response.data;
};

export const downloadStatsCsv = async (from?: string, to?: string): Promise<void> => {
  const response = await apiClient.get<Blob>('/stats/export.csv', {
    params: {
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    },
    responseType: 'blob',
  });
  const objectUrl = window.URL.createObjectURL(response.data);
  const downloadLink = document.createElement('a');
  downloadLink.href = objectUrl;
  downloadLink.download = 'campus-sports-stats.csv';
  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 0);
};

export const triggerNoShowPenalty = async (bookingId: string): Promise<void> => {
  await apiClient.post(`/bookings/${bookingId}/no-show`);
};

export const createAcademicBlock = async (
  professor: UserSession,
  facilityId: string,
  dayIndex: number,
  hour: string,
  courseName: string,
  startDate: string,
  endDate: string,
): Promise<void> => {
  if (professor.role === 'STUDENT') throw new Error('Permisiuni insuficiente.');
  await apiClient.post('/academic-blocks', {
    facilityId,
    dayIndex,
    hour,
    courseName: courseName.trim(),
    startDate,
    endDate,
  });
};

export const deleteAcademicBlock = async (id: string): Promise<void> => {
  await apiClient.delete(`/academic-blocks/${id}`);
};
