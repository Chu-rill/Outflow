import { env } from '../config/env.js';

export const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const toIso = (date: Date) => date.toISOString().slice(0, 10);

/** The calendar day in the app's time zone, so an 11 p.m. purchase isn't filed under tomorrow. */
export const localDay = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: env.APP_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

/** Uses the phone's time only when it includes a time zone. Otherwise the arrival time is safer. */
export function phoneTime(sentAt?: string) {
  const parsed = /(Z|[+-]\d\d:?\d\d)$/.test(sentAt ?? '') ? new Date(sentAt!) : new Date();
  return isNaN(+parsed) ? new Date() : parsed;
}

/** The first day of a month such as "2026-12", and the first day of the next one. */
export function monthRange(month: string) {
  const [year, number] = month.split('-').map(Number);
  return { from: new Date(Date.UTC(year, number - 1, 1)), before: new Date(Date.UTC(year, number, 1)) };
}
