import { API_URL } from './config';
import type { User } from './types';

export class ApiError extends Error {
	constructor(
		public status: number,
		public code: string,
		message: string,
		public details?: { field: string; message: string }[]
	) {
		super(message);
	}
}
/** Thrown when the device has no connection or the server cannot be reached. */
export class NetworkError extends Error {
	constructor() {
		super('You are offline or the server cannot be reached.');
	}
}
export const isNetworkError = (e: unknown): e is NetworkError => e instanceof NetworkError;

export interface Session {
	accessToken: string;
	expiresIn: number;
	user: User;
}

// The access token lives only in memory. The refresh token is an httpOnly cookie the page cannot read.
let accessToken: string | null = null;
let onAuthLost: (() => void) | null = null;
export const setAccessToken = (t: string | null) => (accessToken = t);
export const hasAccessToken = () => accessToken !== null;
export const setAuthLostHandler = (fn: (() => void) | null) => (onAuthLost = fn);

async function send(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<Response> {
	const headers = new Headers(init.headers);
	if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
	if (init.auth !== false && accessToken) headers.set('authorization', `Bearer ${accessToken}`);
	try {
		return await fetch(API_URL + path, { ...init, headers, credentials: 'include' });
	} catch {
		throw new NetworkError();
	}
}

async function toError(res: Response): Promise<ApiError> {
	let body: { error?: { code?: string; message?: string; details?: { field: string; message: string }[] } } = {};
	try {
		body = await res.json();
	} catch {
		/* not JSON */
	}
	return new ApiError(
		res.status,
		body.error?.code ?? 'ERROR',
		body.error?.message ?? `Request failed (${res.status})`,
		body.error?.details
	);
}

let refreshing: Promise<Session> | null = null;

/** Exchanges the refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<Session> {
	refreshing ??= (async () => {
		const res = await send('/auth/refresh', { method: 'POST', auth: false });
		if (!res.ok) throw await toError(res);
		const s = (await res.json()) as Session;
		accessToken = s.accessToken;
		return s;
	})().finally(() => (refreshing = null));
	return refreshing;
}

async function request<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
	for (let attempt = 0; ; attempt++) {
		const res = await send(path, { method, auth, body: body === undefined ? undefined : JSON.stringify(body) });
		if (res.status === 401 && auth && attempt === 0) {
			try {
				await refreshSession();
				continue;
			} catch (e) {
				if (e instanceof ApiError) onAuthLost?.();
				throw e;
			}
		}
		if (!res.ok) throw await toError(res);
		if (res.status === 204) return undefined as T;
		return (await res.json()) as T;
	}
}

export const api = {
	get: <T>(path: string) => request<T>('GET', path),
	post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
	patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
	del: <T = void>(path: string) => request<T>('DELETE', path),
	/** Public endpoints (no token needed) */
	publicPost: <T>(path: string, body: unknown) => request<T>('POST', path, body, false),
	publicGet: <T>(path: string) => request<T>('GET', path, undefined, false),
	/** Binary download with the Authorization header (used for payment QR images). */
	async blob(path: string): Promise<Blob> {
		let res = await send(path);
		if (res.status === 401) {
			await refreshSession();
			res = await send(path);
		}
		if (!res.ok) throw await toError(res);
		return res.blob();
	}
};

export const errorMessage = (e: unknown): string =>
	e instanceof ApiError
		? e.details?.length
			? `${e.message} ${e.details.map((d) => `${d.field}: ${d.message}`).join('; ')}`
			: e.message
		: e instanceof Error
			? e.message
			: 'Something went wrong.';
