import { parseLocalDate, toLocalDateString } from './localDate';

export interface WeekBounds {
  /** Monday, YYYY-MM-DD. */
  start: string;
  /** The Monday after (exclusive end), YYYY-MM-DD. */
  nextStart: string;
  /** All seven days, Monday first. */
  days: string[];
}

/** The Monday-to-Sunday week (local dates) that contains `dateStr` (YYYY-MM-DD). */
export function getWeekBounds(dateStr: string): WeekBounds {
  const d = parseLocalDate(dateStr);
  const dow = d.getDay(); // 0 = Sunday
  d.setDate(d.getDate() + (dow === 0 ? -6 : 1 - dow));
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(toLocalDateString(d));
    d.setDate(d.getDate() + 1);
  }
  return { start: days[0], nextStart: toLocalDateString(d), days };
}
