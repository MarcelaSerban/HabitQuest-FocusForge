import { weekdayOf } from '@/src/lib/dates';

/** Un obicei e scadent într-o zi dacă e „every_day” sau dacă ziua săptămânii e printre zilele alese. */
export function isDueOn(
  habit: { frequency_type: string; target_days: number[] },
  dateKey: string,
): boolean {
  if (habit.frequency_type === 'every_day') return true;
  return habit.frequency_type === 'specific_weekdays' && habit.target_days.includes(weekdayOf(dateKey));
}
