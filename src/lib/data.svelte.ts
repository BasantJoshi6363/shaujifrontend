import { api, errorMessage, isNetworkError } from './api';
import { auth } from './auth.svelte';
import { Db } from './db';
import { SaleError, computeTotals } from './money';
import { pendingBalanceDelta, pendingStockOut } from './overlay';
import type {
	Access, Customer, Invoice, InvoicePayment, Item, OpType, OutboxOp, PaymentMethod, StoreInfo
} from './types';

const uuid = () => crypto.randomUUID();

function deviceId(): string {
	try {
		let d = localStorage.getItem('shauji_device');
		if (!d) localStorage.setItem('shauji_device', (d = uuid()));
		return d;
	} catch {
		return 'unknown';
	}
}

function merge<T extends { id: string }>(current: T[], incoming: T[]): T[] {
	if (incoming.length === 0) return current;
	const map = new Map(current.map((x) => [x.id, x]));
	for (const x of incoming) map.set(x.id, x);
	return [...map.values()];
}

interface PushResult {
	opId: string;
	status: 'ok' | 'error';
	code?: string;
	message?: string;
	retry?: boolean;
	customer?: Customer;
	invoice?: Invoice;
}
interface PullResponse {
	store: StoreInfo;
	access: Access;
	customers: Customer[];
	items: Item[];
	invoices: Invoice[];
	hasMore: boolean;
	nextSince: string;
}

export interface SaleLine {
	itemId: string | null;
	name: string;
	unit: string;
	qty: number;
	unitPricePaisa: number;
}
export interface SaleInput {
	customerId?: string | null;
	lines: SaleLine[];
	discountPaisa: number;
	payments: { method: PaymentMethod; amountPaisa: number; reference?: string }[];
	note?: string;
}

/**
 * Local-first data. Everything the cashier does daily (sell, add a customer, collect credit)
 * is saved on this device first and queued in the outbox. The sync engine sends the queue
 * when a connection exists and pulls changes made elsewhere.
 */
class DataStore {
	// Large lists use $state.raw: they are replaced, not mutated, which keeps big shops fast.
	customers = $state.raw<Customer[]>([]);
	items = $state.raw<Item[]>([]);
	invoices = $state.raw<Invoice[]>([]);
	outbox = $state.raw<OutboxOp[]>([]);
	store = $state<StoreInfo | null>(null);
	access = $state<Access | null>(null);
	syncing = $state(false);
	online = $state(true);
	lastSyncAt = $state<string | null>(null);
	syncError = $state<string | null>(null);
	loaded = $state(false);

	pendingStock = $derived(pendingStockOut(this.invoices));
	pendingBalance = $derived(pendingBalanceDelta(this.invoices, this.outbox));
	pendingCount = $derived(this.outbox.filter((o) => o.status === 'pending').length);
	failedOps = $derived(this.outbox.filter((o) => o.status === 'failed'));

	private db: Db | null = null;
	private storeId: string | null = null;
	private since: string | null = null;
	private timer: ReturnType<typeof setInterval> | null = null;
	private syncAgain = false;

	/** Plan not expired, and (when offline) still inside the offline window granted by the server. */
	get canWrite(): boolean {
		const a = this.access;
		if (!a) return true;
		if (a.state === 'EXPIRED') return false;
		if (!this.online && a.offlineUntil && Date.now() > new Date(a.offlineUntil).getTime()) return false;
		return true;
	}

	stockOf = (item: Item): number | null =>
		item.trackStock && item.stock !== null ? item.stock - (this.pendingStock.get(item.id) ?? 0) : null;

	balanceOf = (c: Customer): number => c.balancePaisa + (this.pendingBalance.get(c.id) ?? 0);

	async open(storeId: string): Promise<void> {
		if (this.storeId === storeId && this.db) return;
		this.close();
		this.storeId = storeId;
		const db = await Db.open(`shauji-${storeId}`);
		this.db = db;
		const [customers, items, invoices, outbox, store, access, since, last] = await Promise.all([
			db.getAll<Customer>('customers'),
			db.getAll<Item>('items'),
			db.getAll<Invoice>('invoices'),
			db.getAll<OutboxOp>('outbox'),
			db.kvGet<StoreInfo>('store'),
			db.kvGet<Access>('access'),
			db.kvGet<string>('since'),
			db.kvGet<string>('lastSyncAt')
		]);
		this.customers = customers;
		this.items = items;
		this.invoices = invoices.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
		this.outbox = outbox.sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
		this.store = store ?? null;
		this.access = access ?? null;
		this.since = since ?? null;
		this.lastSyncAt = last ?? null;
		this.loaded = true;
		this.online = navigator.onLine;
		window.addEventListener('online', this.goOnline);
		window.addEventListener('offline', this.goOffline);
		this.timer = setInterval(() => void this.syncNow(), 60_000);
		void this.syncNow();
	}

	close() {
		if (this.timer) clearInterval(this.timer);
		this.timer = null;
		if (typeof window !== 'undefined') {
			window.removeEventListener('online', this.goOnline);
			window.removeEventListener('offline', this.goOffline);
		}
		this.db?.close();
		this.db = null;
		this.storeId = null;
		this.customers = [];
		this.items = [];
		this.invoices = [];
		this.outbox = [];
		this.store = null;
		this.access = null;
		this.since = null;
		this.loaded = false;
	}

	private goOnline = () => {
		this.online = true;
		void this.syncNow();
	};
	private goOffline = () => {
		this.online = false;
	};

	// ---------------------------------------------------------------- sync

	async syncNow(): Promise<void> {
		if (!this.db) return;
		if (this.syncing) {
			this.syncAgain = true; // something new was queued during a sync: run once more right after
			return;
		}
		if (!navigator.onLine) {
			this.online = false;
			return;
		}
		this.syncing = true;
		this.syncError = null;
		try {
			if (auth.offline) await auth.reconnect();
			await this.push();
			await this.pull();
			this.online = true;
		} catch (e) {
			if (isNetworkError(e)) this.online = false;
			else this.syncError = errorMessage(e);
		} finally {
			this.syncing = false;
			if (this.syncAgain) {
				this.syncAgain = false;
				void this.syncNow();
			}
		}
	}

	private async push(): Promise<void> {
		for (let round = 0; round < 20; round++) {
			const batch = this.outbox.filter((o) => o.status === 'pending').slice(0, 50);
			if (batch.length === 0) return;
			const res = await api.post<{ results: PushResult[] }>(`/stores/${this.storeId}/sync/push`, {
				ops: batch.map((o) => ({ opId: o.opId, type: o.type, clientCreatedAt: o.clientCreatedAt, payload: o.payload }))
			});
			let progressed = false;
			const customers: Customer[] = [];
			const invoices: Invoice[] = [];
			for (const r of res.results) {
				const op = batch.find((o) => o.opId === r.opId);
				if (!op) continue;
				if (r.status === 'ok') {
					progressed = true;
					await this.removeOp(op);
					if (r.customer) customers.push(r.customer);
					if (r.invoice) invoices.push(r.invoice);
				} else if (r.retry) {
					await this.updateOp({ ...op, attempts: op.attempts + 1 });
				} else {
					progressed = true;
					await this.markFailed(op, r.message ?? r.code ?? 'Rejected by the server');
				}
			}
			if (customers.length) await this.saveCustomers(customers);
			if (invoices.length) await this.saveInvoices(invoices);
			if (!progressed) return; // only temporary errors left: try again later
		}
	}

	private async pull(): Promise<void> {
		const db = this.db!;
		for (let page = 0; page < 50; page++) {
			const q = this.since ? `?since=${encodeURIComponent(this.since)}` : '';
			const r = await api.get<PullResponse>(`/stores/${this.storeId}/sync/pull${q}`);
			this.store = r.store;
			this.access = r.access;
			await db.kvSet('store', r.store);
			await db.kvSet('access', r.access);
			await this.saveCustomers(r.customers);
			await db.putMany('items', r.items);
			this.items = merge(this.items, r.items);
			await this.saveInvoices(r.invoices);
			this.since = r.nextSince;
			await db.kvSet('since', r.nextSince);
			if (!r.hasMore) break;
		}
		this.lastSyncAt = new Date().toISOString();
		await db.kvSet('lastSyncAt', this.lastSyncAt);
	}

	// ----------------------------------------------------------- local writes

	private async saveCustomers(list: Customer[]) {
		await this.db!.putMany('customers', list);
		this.customers = merge(this.customers, list);
	}
	private async saveInvoices(list: Invoice[]) {
		await this.db!.putMany('invoices', list);
		this.invoices = merge(this.invoices, list).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
	}

	private async enqueue(type: OpType, payload: Record<string, unknown>): Promise<void> {
		const op: OutboxOp = {
			opId: uuid(), type, payload, clientCreatedAt: new Date().toISOString(), status: 'pending', attempts: 0
		};
		op.seq = await this.db!.add('outbox', op);
		await this.db!.put('outbox', op); // store the record with its generated seq
		this.outbox = [...this.outbox, op];
	}
	private async updateOp(op: OutboxOp) {
		await this.db!.put('outbox', op);
		this.outbox = this.outbox.map((o) => (o.seq === op.seq ? op : o));
	}
	private async removeOp(op: OutboxOp) {
		await this.db!.delete('outbox', op.seq!);
		this.outbox = this.outbox.filter((o) => o.seq !== op.seq);
	}
	private async markFailed(op: OutboxOp, message: string) {
		await this.updateOp({ ...op, status: 'failed', error: message });
		if (op.type === 'invoice.create') {
			const id = op.payload.id as string;
			const inv = this.invoices.find((i) => i.id === id);
			if (inv) await this.saveInvoices([{ ...inv, failed: true }]);
		}
	}

	async retryFailed(op: OutboxOp) {
		await this.updateOp({ ...op, status: 'pending', error: undefined, attempts: 0 });
		if (op.type === 'invoice.create') {
			const inv = this.invoices.find((i) => i.id === op.payload.id);
			if (inv) await this.saveInvoices([{ ...inv, failed: false }]);
		}
		void this.syncNow();
	}
	async discardFailed(op: OutboxOp) {
		await this.removeOp(op);
		if (op.type === 'invoice.create') {
			const id = op.payload.id as string;
			await this.db!.delete('invoices', id);
			this.invoices = this.invoices.filter((i) => i.id !== id);
		}
	}

	async createCustomer(input: { name: string; phone?: string; address?: string }): Promise<Customer> {
		const c: Customer = {
			id: uuid(), name: input.name, phone: input.phone ?? null, address: input.address ?? null, note: null,
			creditLimitPaisa: null, isActive: true, balancePaisa: 0, updatedAt: new Date().toISOString()
		};
		await this.saveCustomers([c]);
		await this.enqueue('customer.create', {
			id: c.id, name: c.name,
			...(c.phone ? { phone: c.phone } : {}),
			...(c.address ? { address: c.address } : {})
		});
		void this.syncNow();
		return c;
	}

	async collectPayment(customerId: string, p: { method: PaymentMethod; amountPaisa: number; reference?: string; note?: string }) {
		await this.enqueue('payment.create', {
			id: uuid(), customerId, method: p.method, amountPaisa: p.amountPaisa,
			...(p.reference ? { reference: p.reference } : {}),
			...(p.note ? { note: p.note } : {}),
			receivedAt: new Date().toISOString()
		});
		void this.syncNow();
	}

	/** Creates the invoice on this device right away (works offline) and queues it for the server. */
	async createSale(input: SaleInput): Promise<Invoice> {
		if (!this.store) throw new SaleError('NO_STORE', 'Store is not loaded yet.');
		if (!this.canWrite) throw new SaleError('SUBSCRIPTION_EXPIRED', 'Your plan has expired. Renew to create new invoices.');

		const totals = computeTotals(input.lines, input.discountPaisa, this.store.vatEnabled);
		const paid = input.payments.reduce((s, p) => s + p.amountPaisa, 0);
		if (paid > totals.totalPaisa) throw new SaleError('OVERPAID', 'Payments are more than the total.');
		const due = totals.totalPaisa - paid;
		const customer = input.customerId ? this.customers.find((c) => c.id === input.customerId) : undefined;
		if (input.customerId && !customer) throw new SaleError('CUSTOMER_NOT_FOUND', 'Customer not found.');
		if (due > 0 && !customer) throw new SaleError('CREDIT_NEEDS_CUSTOMER', 'Choose a customer to sell on credit.');
		if (customer && due > 0 && customer.creditLimitPaisa !== null && this.balanceOf(customer) + due > customer.creditLimitPaisa) {
			throw new SaleError('CREDIT_LIMIT_EXCEEDED', 'This sale is over the customer’s credit limit.');
		}

		const id = uuid();
		const now = new Date().toISOString();
		const payments: InvoicePayment[] = input.payments.map((p) => ({
			id: uuid(), method: p.method, amountPaisa: p.amountPaisa, reference: p.reference ?? null, receivedAt: now, voidedAt: null
		}));
		const invoice: Invoice = {
			id, number: `T-${id.slice(0, 4).toUpperCase()}`, status: 'ISSUED', issuedAt: now,
			customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone } : null,
			subtotalPaisa: totals.subtotalPaisa, discountPaisa: totals.discountPaisa, vatPaisa: totals.vatPaisa,
			totalPaisa: totals.totalPaisa, paidPaisa: paid, duePaisa: due, note: input.note ?? null,
			lines: input.lines.map((l, i) => ({
				itemId: l.itemId, name: l.name, unit: l.unit, qty: l.qty, unitPricePaisa: l.unitPricePaisa, lineTotalPaisa: totals.lineTotals[i]!
			})),
			payments, voidedAt: null, voidReason: null, pending: true
		};

		await this.saveInvoices([invoice]);
		await this.enqueue('invoice.create', {
			id, ...(customer ? { customerId: customer.id } : {}),
			lines: input.lines.map((l) =>
				l.itemId ? { itemId: l.itemId, qty: l.qty, unitPricePaisa: l.unitPricePaisa } : { name: l.name, unit: l.unit, qty: l.qty, unitPricePaisa: l.unitPricePaisa }
			),
			discountPaisa: totals.discountPaisa,
			payments: input.payments.map((p) => ({ method: p.method, amountPaisa: p.amountPaisa, ...(p.reference ? { reference: p.reference } : {}) })),
			issuedAt: now, clientCreatedAt: now, deviceId: deviceId(),
			...(input.note ? { note: input.note } : {})
		});
		void this.syncNow();
		return invoice;
	}

	/** Items sold most often recently, for the quick-pick grid. */
	topItems(limit = 12): Item[] {
		const counts = new Map<string, number>();
		for (const inv of this.invoices.slice(0, 300)) {
			for (const l of inv.lines) if (l.itemId) counts.set(l.itemId, (counts.get(l.itemId) ?? 0) + 1);
		}
		const active = this.items.filter((i) => i.isActive);
		return [...active]
			.sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || a.name.localeCompare(b.name))
			.slice(0, limit);
	}

	/** Small device-side cache for things like payment QR images (needed at the counter even offline). */
	cacheGet<T>(key: string): Promise<T | undefined> {
		return this.db ? this.db.kvGet<T>(`cache:${key}`) : Promise.resolve(undefined);
	}
	async cacheSet(key: string, value: unknown): Promise<void> {
		await this.db?.kvSet(`cache:${key}`, value);
	}

	async clearLocalData() {
		const id = this.storeId;
		this.close();
		if (id) indexedDB.deleteDatabase(`shauji-${id}`);
	}
}

export const data = new DataStore();
