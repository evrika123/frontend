export const DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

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

export const getNextDateForWeekday = (dayIndex: number, from = new Date()): string => {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const mondayBasedToday = (date.getDay() + 6) % 7;
  const daysUntil = (dayIndex - mondayBasedToday + 7) % 7;
  date.setDate(date.getDate() + daysUntil);
  return formatLocalIsoDate(date);
};
