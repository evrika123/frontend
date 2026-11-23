export const DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

export const getDateForWeekday = (dayIndex: number, from = new Date()): string => {
  const date = new Date(from);
  const mondayBasedToday = (date.getDay() + 6) % 7;
  const daysUntil = (dayIndex - mondayBasedToday + 7) % 7;
  date.setDate(date.getDate() + daysUntil);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
