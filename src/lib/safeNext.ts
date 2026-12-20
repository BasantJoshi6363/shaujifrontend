/** Only allow redirecting to a path on this site (blocks "//evil.com" and absolute URLs). */
export const safeNext = (raw: string | null, fallback = '/app'): string =>
	raw && /^\/(?![/\\])/.test(raw) ? raw : fallback;
