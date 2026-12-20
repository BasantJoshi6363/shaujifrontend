import type { Lang } from './types';

/** All money is integer paisa (1 NPR = 100 paisa). Quantities have up to 3 decimals (stored as thousandths). */
export const VAT_PERCENT = 13;
export const MAX_AMOUNT_PAISA = 2_000_000_000;

export class SaleError extends Error {
	constructor(
		public code: string,
		message: string
	) {
		super(message);
	}
}

export const toMilli = (qty: number) => Math.round(qty * 1000);
export const lineTotalPaisa = (qtyMilli: number, unitPricePaisa: number) =>
	Math.round((qtyMilli * unitPricePaisa) / 1000);

export interface Totals {
	lineTotals: number[];
	subtotalPaisa: number;
	discountPaisa: number;
	vatPaisa: number;
	totalPaisa: number;
}

/** Same rules as the server, so the receipt shown offline equals the one the server will save. */
export function computeTotals(
	lines: { qty: number; unitPricePaisa: number }[],
	discountPaisa: number,
	vatEnabled: boolean
): Totals {
	const lineTotals = lines.map((l) => lineTotalPaisa(toMilli(l.qty), l.unitPricePaisa));
	const subtotalPaisa = lineTotals.reduce((a, b) => a + b, 0);
	if (discountPaisa > subtotalPaisa) throw new SaleError('DISCOUNT_TOO_LARGE', 'Discount is more than the subtotal');
	const taxable = subtotalPaisa - discountPaisa;
	const vatPaisa = vatEnabled ? Math.round((taxable * VAT_PERCENT) / 100) : 0;
	const totalPaisa = taxable + vatPaisa;
	if (totalPaisa > MAX_AMOUNT_PAISA) throw new SaleError('TOTAL_TOO_LARGE', 'Total is too large');
	return { lineTotals, subtotalPaisa, discountPaisa, vatPaisa, totalPaisa };
}

const NE_DIGITS = '०१२३४५६७८९';
export const toNeDigits = (s: string) => s.replace(/\d/g, (d) => NE_DIGITS[Number(d)] ?? d);
const fromNeDigits = (s: string) => s.replace(/[०-९]/g, (d) => String(NE_DIGITS.indexOf(d)));

/** Lakh/crore grouping: Rs 1,23,456 (decimals only when there are paisa). */
export function formatNpr(paisa: number, lang: Lang = 'en'): string {
	const sign = paisa < 0 ? '-' : '';
	const abs = Math.abs(paisa);
	const rupees = Math.trunc(abs / 100);
	const paise = abs % 100;
	let out = new Intl.NumberFormat('en-IN').format(rupees);
	if (paise) out += '.' + String(paise).padStart(2, '0');
	if (lang === 'ne') return `${sign}रु ${toNeDigits(out)}`;
	return `${sign}Rs ${out}`;
}

/** "1,250.5" -> 125050. Returns null for anything that is not a valid amount (max 2 decimals). */
export function parseRupees(input: string): number | null {
	const s = fromNeDigits(input.trim()).replace(/,/g, '');
	const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(s);
	if (!m) return null;
	const paisa = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0') || 0);
	return paisa <= MAX_AMOUNT_PAISA ? paisa : null;
}

/** Quantity with up to 3 decimals, > 0 and <= 10,000. */
export function parseQty(input: string): number | null {
	const s = fromNeDigits(input.trim());
	if (!/^\d{1,5}(\.\d{1,3})?$/.test(s)) return null;
	const q = Number(s);
	return q > 0 && q <= 10_000 ? q : null;
}

export const paisaToRupeeString = (paisa: number) => (paisa % 100 ? (paisa / 100).toFixed(2) : String(paisa / 100));

export function formatQty(q: number, lang: Lang = 'en'): string {
	const s = String(Math.round(q * 1000) / 1000);
	return lang === 'ne' ? toNeDigits(s) : s;
}
