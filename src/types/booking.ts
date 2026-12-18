export type UserRole = 'STUDENT' | 'PROFESSOR' | 'ADMIN';

export interface UserSession {
  id: string;
  fullName: string;
  role: UserRole;
  email: string;
  token: string;
}

export type BookingStatus =
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'CANCELLED_STUDENT'
  | 'CANCELLED_ADMIN';

export interface BookingRecord {
  id: string;
  userId: string;
  userName: string;
  facilityId: string;
  facilityName: string;
  dayIndex: number;
  hour: string;
  bookingDate: string;
  status: BookingStatus;
  pinCode: string;
  checkInAt?: string | null;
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
  bookingDate: string;
  status: 'WAITING' | 'NOTIFIED' | 'EXPIRED' | 'CONVERTED';
}

export interface PenaltyRecord {
  id: string;
  userId: string;
  bookingId: string;
  reason: string;
  createdAt: string;
  expiresAt: string;
}

export interface NotificationRecord {
  id: string;
  bookingId: string | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AcademicBlockRecord {
  id: string;
  professorId?: string;
  professorName: string;
  facilityId: string;
  facilityName?: string;
  dayIndex: number;
  hour: string;
  courseName: string;
  startDate: string;
  endDate: string;
}

export interface MaintenanceBlockRecord {
  id: string;
  facilityId: string;
  facilityName: string;
  createdBy: string;
  createdByName: string;
  reason: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  createdAt: string;
}
