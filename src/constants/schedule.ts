import type { UserSession } from '../types/booking';

export const DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

export const HOURS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
];

export const DEMO_ACCOUNTS: UserSession[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'levi.clipa@student.usv.ro',
    fullName: 'Clipa Levi Evelin',
    role: 'STUDENT',
    token: 'jwt-demo-levi',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'rebeca.hutu@student.usv.ro',
    fullName: 'Hutu Rebeca Erica',
    role: 'STUDENT',
    token: 'jwt-demo-rebeca',
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    email: 'mihai.popescu@usv.ro',
    fullName: 'Conf. dr. Mihai Popescu',
    role: 'PROFESSOR',
    token: 'jwt-demo-prof',
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    email: 'admin.complex@usv.ro',
    fullName: 'Recepție Complex USV',
    role: 'ADMIN',
    token: 'jwt-demo-admin',
  },
];

