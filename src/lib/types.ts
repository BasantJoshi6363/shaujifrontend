export type Lang = 'en' | 'ne';
export type Role = 'OWNER' | 'MANAGER' | 'CASHIER' | 'STAFF';
export type PaymentMethod = 'CASH' | 'ESEWA' | 'FONEPAY' | 'KHALTI' | 'BANK' | 'OTHER';
export type StoreType = 'GENERAL_STORE' | 'CLOTHES_STORE' | 'BEAUTY_PARLOUR' | 'GYM' | 'OTHER';

export interface User {
	id: string;
	name: string;
	email: string;
	phone: string | null;
	isSuperAdmin: boolean;
}
export interface StoreRef {
	id: string;
	name: string;
	type: StoreType;
	role: Role;
}
export interface StoreInfo {
	id: string;
	name: string;
	type: StoreType;
	phone: string;
	address: string;
	panNumber: string | null;
	vatEnabled: boolean;
	inventoryEnabled: boolean;
	invoicePrefix: string;
}
export interface Customer {
	id: string;
	name: string;
	phone: string | null;
	address: string | null;
	note: string | null;
	creditLimitPaisa: number | null;
	isActive: boolean;
	balancePaisa: number; // positive = customer owes the shop
	updatedAt: string;
}
export interface Item {
	id: string;
	name: string;
	type: 'PRODUCT' | 'SERVICE';
	barcode: string | null;
	unit: string;
	pricePaisa: number;
	costPaisa?: number | null;
	trackStock: boolean;
	stock: number | null;
	lowStock: number | null;
	isLow: boolean;
	isActive: boolean;
	updatedAt: string;
}
export interface InvoiceLine {
	itemId: string | null;
	name: string;
	unit: string;
	qty: number;
	unitPricePaisa: number;
	lineTotalPaisa: number;
}
export interface InvoicePayment {
	id: string;
	method: PaymentMethod;
	amountPaisa: number;
	reference: string | null;
	receivedAt: string;
	voidedAt: string | null;
}
export interface Invoice {
	id: string;
	number: string;
	status: 'ISSUED' | 'VOID';
	issuedAt: string;
	customer: { id: string; name: string; phone: string | null } | null;
	subtotalPaisa: number;
	discountPaisa: number;
	vatPaisa: number;
	totalPaisa: number;
	paidPaisa: number;
	duePaisa: number;
	note: string | null;
	lines: InvoiceLine[];
	payments: InvoicePayment[];
	voidedAt: string | null;
	voidReason: string | null;
	/** true while the invoice exists only on this device (not yet accepted by the server) */
	pending?: boolean;
	/** the server refused it (see the sync issues list); it no longer counts towards stock or balances */
	failed?: boolean;
}
export interface Access {
	state: 'ACTIVE' | 'GRACE' | 'EXPIRED';
	endsAt: string | null;
	offlineUntil: string | null;
	graceDays: number;
}
export type OpType = 'customer.create' | 'invoice.create' | 'payment.create';
export interface OutboxOp {
	seq?: number;
	opId: string;
	type: OpType;
	payload: Record<string, unknown>;
	clientCreatedAt: string;
	status: 'pending' | 'failed';
	error?: string;
	attempts: number;
}
