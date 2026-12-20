import { api, NetworkError, refreshSession, setAccessToken, setAuthLostHandler, type Session } from './api';
import type { Role, StoreRef, User } from './types';

const CACHE = 'shauji_session';
const STORE_KEY = 'shauji_store';

interface Cached {
	user: User;
	stores: StoreRef[];
	storeId: string | null;
}

class Auth {
	user = $state<User | null>(null);
	stores = $state<StoreRef[]>([]);
	storeId = $state<string | null>(null);
	ready = $state(false);
	/** true when the page was opened without a connection and the session is restored from this device */
	offline = $state(false);

	get store(): StoreRef | undefined {
		return this.stores.find((s) => s.id === this.storeId);
	}
	get role(): Role | null {
		return this.store?.role ?? null;
	}
	get isManager(): boolean {
		return this.role === 'OWNER' || this.role === 'MANAGER';
	}
	get isOwner(): boolean {
		return this.role === 'OWNER';
	}

	async init(): Promise<void> {
		if (this.ready) return;
		setAuthLostHandler(() => this.clear());
		try {
			const s = await refreshSession();
			this.user = s.user;
			await this.loadMe();
		} catch (e) {
			if (e instanceof NetworkError) this.restoreFromDevice();
			else this.clear();
		}
		this.ready = true;
	}

	private restoreFromDevice() {
		try {
			const raw = localStorage.getItem(CACHE);
			if (!raw) return;
			const c = JSON.parse(raw) as Cached;
			this.user = c.user;
			this.stores = c.stores;
			this.pickStore(c.storeId);
			this.offline = true;
		} catch {
			/* ignore broken cache */
		}
	}

	/** Called by the sync engine when the connection is back after an offline start. */
	async reconnect(): Promise<void> {
		const s = await refreshSession();
		this.user = s.user;
		this.offline = false;
		await this.loadMe();
	}

	async loadMe(): Promise<void> {
		const me = await api.get<{ user: User; stores: StoreRef[] }>('/auth/me');
		this.user = me.user;
		this.stores = me.stores;
		this.pickStore();
		try {
			localStorage.setItem(CACHE, JSON.stringify({ user: this.user, stores: this.stores, storeId: this.storeId } satisfies Cached));
		} catch {
			/* storage full or blocked */
		}
	}

	pickStore(preferred?: string | null) {
		let saved = preferred ?? null;
		try {
			saved ??= localStorage.getItem(STORE_KEY);
		} catch {
			/* ignore */
		}
		this.storeId = this.stores.find((s) => s.id === saved)?.id ?? this.stores[0]?.id ?? null;
		try {
			if (this.storeId) localStorage.setItem(STORE_KEY, this.storeId);
		} catch {
			/* ignore */
		}
	}

	private async start(s: Session) {
		setAccessToken(s.accessToken);
		this.user = s.user;
		this.offline = false;
		await this.loadMe();
	}

	async login(email: string, password: string) {
		await this.start(await api.publicPost<Session>('/auth/login', { email, password }));
	}
	async verifyEmail(email: string, code: string) {
		await this.start(await api.publicPost<Session>('/auth/verify-email', { email, code }));
	}

	async logout() {
		try {
			await api.post('/auth/logout');
		} catch {
			/* offline: the cookie expires on its own */
		}
		this.clear();
	}

	clear() {
		setAccessToken(null);
		this.user = null;
		this.stores = [];
		this.storeId = null;
		try {
			localStorage.removeItem(CACHE);
		} catch {
			/* ignore */
		}
	}
}

export const auth = new Auth();
