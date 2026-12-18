export const API_BASE = 'http://localhost:5000/api/v1';
export const DEMO_PASSWORD = 'test123';

export const CY_USERS = {
  student1: {
    id: 'c1000001-1111-4111-8111-000000000001',
    email: 'cy.student1@student.usv.ro',
    fullName: 'Student Unu Cypress',
  },
  student2: {
    id: 'c1000002-2222-4222-8222-000000000002',
    email: 'cy.student2@student.usv.ro',
    fullName: 'Student Doi Cypress',
  },
  student3: {
    id: 'c1000003-3333-4333-8333-000000000003',
    email: 'cy.student3@student.usv.ro',
    fullName: 'Student Trei Cypress',
  },
  prof1: {
    id: 'c1000004-4444-4444-8444-000000000004',
    email: 'cy.prof1@usv.ro',
    fullName: 'Prof Unu Cypress',
  },
  prof2: {
    id: 'c1000005-5555-4555-8555-000000000005',
    email: 'cy.prof2@usv.ro',
    fullName: 'Prof Doi Cypress',
  },
  admin: {
    id: 'c1000006-6666-4666-8666-000000000006',
    email: 'cy.admin@usv.ro',
    fullName: 'Admin Cypress',
  },
} as const;

export const CY_FACILITIES = {
  exclusive: {
    id: 'fc000001-aaaa-4b00-8000-000000000001',
    name: 'Teren Test Cypress',
    type: 'TENNIS',
  },
  concurrent: {
    id: 'fc000002-aaaa-4b00-8000-000000000002',
    name: 'Bazin Test Cypress',
    type: 'POOL',
  },
} as const;

export const REAL_ACCOUNTS = {
  student: { email: 'levi.clipa@student.usv.ro', fullName: 'Clipa Levi Evelin', role: 'STUDENT' },
  professor: { email: 'mihai.popescu@usv.ro', fullName: 'Conf. dr. Mihai Popescu', role: 'PROFESSOR' },
  admin: { email: 'admin.complex@usv.ro', fullName: 'Recepție Complex Sportiv USV', role: 'ADMIN' },
} as const;

export const DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'] as const;

const formatLocalIsoDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getDateForWeekday = (dayIndex: number, weekOffset = 0, from = new Date()): string => {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const mondayBasedToday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - mondayBasedToday + weekOffset * 7 + dayIndex);
  return formatLocalIsoDate(date);
};

export const getTodayInfo = () => {
  const now = new Date();
  const dayIndex = (now.getDay() + 6) % 7;
  return {
    dayIndex,
    dayName: DAYS[dayIndex],
    dateStr: getDateForWeekday(dayIndex, 0, now),
  };
};

export const getTomorrowInfo = () => {
  const now = new Date();
  const todayDayIndex = (now.getDay() + 6) % 7;
  const isNextWeek = todayDayIndex === 6;
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const dayIndex = (tomorrow.getDay() + 6) % 7;
  return {
    dayIndex,
    dayName: DAYS[dayIndex],
    dateStr: formatLocalIsoDate(tomorrow),
    isNextWeek,
  };
};

export const getYesterdayDateStr = (): string => {
  const d = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
