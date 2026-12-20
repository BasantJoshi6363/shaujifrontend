import type { Lang } from './types';

// Nepal Standard Time is UTC+05:45 all year.
const NPT_OFFSET_MS = 345 * 60 * 1000;
const DAY_MS = 86_400_000;

export const todayNpt = (now = new Date()): string =>
	new Date(now.getTime() + NPT_OFFSET_MS).toISOString().slice(0, 10);

export function nptDayRange(date: string): { start: number; end: number } {
	const [y, m, d] = date.split('-').map(Number) as [number, number, number];
	const start = Date.UTC(y, m - 1, d) - NPT_OFFSET_MS;
	return { start, end: start + DAY_MS };
}

export const isOnNptDay = (iso: string, date: string) => {
	const t = new Date(iso).getTime();
	const { start, end } = nptDayRange(date);
	return t >= start && t < end;
};

export function formatDateTime(iso: string, lang: Lang = 'en'): string {
	return new Intl.DateTimeFormat(lang === 'ne' ? 'ne-NP' : 'en-GB', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: 'Asia/Kathmandu'
	}).format(new Date(iso));
}

export function formatDate(iso: string, lang: Lang = 'en'): string {
	return new Intl.DateTimeFormat(lang === 'ne' ? 'ne-NP' : 'en-GB', {
		dateStyle: 'medium',
		timeZone: 'Asia/Kathmandu'
	}).format(new Date(iso));
}

export function daysUntil(iso: string, now = new Date()): number {
	return Math.ceil((new Date(iso).getTime() - now.getTime()) / DAY_MS);
}
