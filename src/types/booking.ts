export type UserRole = 'STUDENT' | 'PROFESSOR' | 'ADMIN';

export interface UserSession {
  id: string;
  fullName: string;
  role: UserRole;
  email?: string;
  token?: string;
}

export type BookingStatus = 'CONFIRMED' | 'CHECKED_IN' | 'NO_SHOW' | 'CANCELLED_STUDENT';

export interface BookingRecord {
  id: string;
  userId: string;
  userName: string;
  facilityId: string;
  facilityName: string;
  dayIndex: number;
  hour: string;
  status: BookingStatus;
  pinCode: string;
  createdAt: string;
}

export interface WaitlistRecord {
  id: string;
  userId: string;
  userName: string;
  facilityId: string;
  facilityName: string;
  dayIndex: number;
  hour: string;
  position: number;
  status: 'WAITING' | 'CONVERTED';
}

export interface PenaltyRecord {
  id: string;
  userId: string;
  bookingId: string;
  reason: string;
  createdAt: string;
}

export interface AcademicBlockRecord {
  id: string;
  professorName: string;
  facilityId: string;
  dayIndex: number;
  hour: string;
  courseName: string;
  startDate: string;
  endDate: string;
}
