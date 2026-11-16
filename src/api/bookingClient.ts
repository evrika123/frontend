import type {
  AcademicBlockRecord,
  BookingRecord,
  PenaltyRecord,
  UserSession,
  WaitlistRecord,
} from '../types/booking';
import type { Facility } from '../types/facility';

const KEYS = {
  BOOKINGS: 'csb_bookings_v1',
  WAITLIST: 'csb_waitlist_v1',
  PENALTIES: 'csb_penalties_v1',
  BLOCKS: 'csb_academic_blocks_v1',
};

const read = <T>(key: string): T[] => {
  const raw = localStorage.getItem(key);
  if (!raw) return [];

  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`Datele salvate pentru "${key}" nu au formatul așteptat.`);
  }
  return parsed as T[];
};

const write = <T>(key: string, data: T[]): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

const generatePin = () => String(Math.floor(1000 + Math.random() * 9000));

export const getBookings = async () => read<BookingRecord>(KEYS.BOOKINGS);
export const getWaitlistEntries = async () => read<WaitlistRecord>(KEYS.WAITLIST);
export const getPenalties = async () => read<PenaltyRecord>(KEYS.PENALTIES);
export const getAcademicBlocks = async () => read<AcademicBlockRecord>(KEYS.BLOCKS);

export const createBooking = async (
  user: UserSession,
  facility: Facility,
  dayIndex: number,
  hour: string,
): Promise<BookingRecord> => {
  if (user.role !== 'STUDENT') throw new Error('Doar studenții pot crea rezervări.');

  if (read<PenaltyRecord>(KEYS.PENALTIES).filter((p) => p.userId === user.id).length >= 2) {
    throw new Error('Cont suspendat: ai acumulat 2 penalizări active (No-Show).');
  }

  const bookings = read<BookingRecord>(KEYS.BOOKINGS);
  const userActive = bookings.filter(
    (b) => b.userId === user.id && (b.status === 'CONFIRMED' || b.status === 'CHECKED_IN'),
  );

  if (userActive.length >= 2) {
    throw new Error('Ai atins cota maximă de 2 rezervări active simultan.');
  }

  if (userActive.some((b) => b.facilityId === facility.id && b.dayIndex === dayIndex && b.hour === hour)) {
    throw new Error('Ai deja o rezervare pe acest interval.');
  }

  const slotBooked = bookings.filter(
    (b) =>
      b.facilityId === facility.id &&
      b.dayIndex === dayIndex &&
      b.hour === hour &&
      (b.status === 'CONFIRMED' || b.status === 'CHECKED_IN'),
  ).length;

  const limit = facility.isExclusive ? 1 : facility.maxCapacity;
  if (slotBooked >= limit) {
    throw new Error('Slot ocupat. Te poți înscrie pe lista de așteptare.');
  }

  const record: BookingRecord = {
    id: crypto.randomUUID(),
    userId: user.id,
    userName: user.fullName,
    facilityId: facility.id,
    facilityName: facility.name,
    dayIndex,
    hour,
    status: 'CONFIRMED',
    pinCode: generatePin(),
    createdAt: new Date().toISOString(),
  };

  write(KEYS.BOOKINGS, [record, ...bookings]);
  return record;
};

export const joinWaitlist = async (
  user: UserSession,
  facility: Facility,
  dayIndex: number,
  hour: string,
): Promise<WaitlistRecord> => {
  if (user.role !== 'STUDENT') throw new Error('Doar studenții pot intra pe lista de așteptare.');

  const waitlist = read<WaitlistRecord>(KEYS.WAITLIST);
  const slotQueue = waitlist.filter(
    (w) => w.facilityId === facility.id && w.dayIndex === dayIndex && w.hour === hour && w.status === 'WAITING',
  );

  if (slotQueue.some((w) => w.userId === user.id)) {
    throw new Error('Ești deja înscris pe lista de așteptare pentru acest slot.');
  }

  const entry: WaitlistRecord = {
    id: crypto.randomUUID(),
    userId: user.id,
    userName: user.fullName,
    facilityId: facility.id,
    facilityName: facility.name,
    dayIndex,
    hour,
    position: slotQueue.length + 1,
    status: 'WAITING',
  };

  write(KEYS.WAITLIST, [...waitlist, entry]);
  return entry;
};

const releaseAndPromote = (bookings: BookingRecord[], target: BookingRecord) => {
  const waitlist = read<WaitlistRecord>(KEYS.WAITLIST);
  const nextInLine = waitlist
    .filter(
      (w) =>
        w.facilityId === target.facilityId &&
        w.dayIndex === target.dayIndex &&
        w.hour === target.hour &&
        w.status === 'WAITING',
    )
    .sort((a, b) => a.position - b.position)[0];

  if (!nextInLine) {
    write(KEYS.BOOKINGS, bookings);
    return;
  }

  const promotedBooking: BookingRecord = {
    id: crypto.randomUUID(),
    userId: nextInLine.userId,
    userName: nextInLine.userName,
    facilityId: target.facilityId,
    facilityName: target.facilityName,
    dayIndex: target.dayIndex,
    hour: target.hour,
    status: 'CONFIRMED',
    pinCode: generatePin(),
    createdAt: new Date().toISOString(),
  };

  write(KEYS.BOOKINGS, [promotedBooking, ...bookings]);
  write(
    KEYS.WAITLIST,
    waitlist.map((w) => (w.id === nextInLine.id ? { ...w, status: 'CONVERTED' } : w)),
  );
};

export const cancelBooking = async (bookingId: string): Promise<void> => {
  const bookings = read<BookingRecord>(KEYS.BOOKINGS);
  const target = bookings.find((b) => b.id === bookingId);
  if (!target) throw new Error('Rezervarea nu există.');

  const updated = bookings.map((b) =>
    b.id === bookingId ? { ...b, status: 'CANCELLED_STUDENT' as const } : b,
  );
  releaseAndPromote(updated, target);
};

export const checkInWithPin = async (pinCode: string): Promise<BookingRecord> => {
  const bookings = read<BookingRecord>(KEYS.BOOKINGS);
  const match = bookings.find((b) => b.pinCode === pinCode.trim() && b.status === 'CONFIRMED');
  if (!match) throw new Error('Cod PIN invalid sau rezervare deja procesată.');

  const updated = { ...match, status: 'CHECKED_IN' as const };
  write(
    KEYS.BOOKINGS,
    bookings.map((b) => (b.id === match.id ? updated : b)),
  );
  return updated;
};

export const triggerNoShowPenalty = async (bookingId: string): Promise<void> => {
  const bookings = read<BookingRecord>(KEYS.BOOKINGS);
  const target = bookings.find((b) => b.id === bookingId && b.status === 'CONFIRMED');
  if (!target) throw new Error('Rezervarea nu este activă.');

  const penalties = read<PenaltyRecord>(KEYS.PENALTIES);
  write(KEYS.PENALTIES, [
    {
      id: crypto.randomUUID(),
      userId: target.userId,
      bookingId: target.id,
      reason: 'Lipsă check-in în primele 15 minute',
      createdAt: new Date().toISOString(),
    },
    ...penalties,
  ]);

  const updated = bookings.map((b) =>
    b.id === bookingId ? { ...b, status: 'NO_SHOW' as const } : b,
  );
  releaseAndPromote(updated, target);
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

  const blocks = read<AcademicBlockRecord>(KEYS.BLOCKS);
  write(KEYS.BLOCKS, [
    {
      id: crypto.randomUUID(),
      professorName: professor.fullName,
      facilityId,
      dayIndex,
      hour,
      courseName: courseName.trim(),
      startDate,
      endDate,
    },
    ...blocks,
  ]);
};

export const deleteAcademicBlock = async (id: string): Promise<void> => {
  write(
    KEYS.BLOCKS,
    read<AcademicBlockRecord>(KEYS.BLOCKS).filter((b) => b.id !== id),
  );
};
