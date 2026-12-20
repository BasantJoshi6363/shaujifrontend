import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SaleError, computeTotals, formatNpr, formatQty, parseQty, parseRupees } from './money';
import { pendingBalanceDelta, pendingStockOut } from './overlay';
import { summarizeLocal } from './summary';
import { isOnNptDay, nptDayRange, todayNpt } from './time';
import type { Invoice, OutboxOp } from './types';

test('totals match the server rules (integer maths, VAT after discount)', () => {
	const t = computeTotals([{ qty: 2.5, unitPricePaisa: 15000 }], 0, false);
	assert.equal(t.totalPaisa, 37500);
	const v = computeTotals([{ qty: 1, unitPricePaisa: 100000 }], 10000, true);
	assert.equal(v.vatPaisa, 11700);
	assert.equal(v.totalPaisa, 101700);
	assert.throws(() => computeTotals([{ qty: 1, unitPricePaisa: 1000 }], 2000, false), SaleError);
});

test('formatNpr uses lakh grouping, and Nepali digits for ne', () => {
	assert.equal(formatNpr(12345600), 'Rs 1,23,456');
	assert.equal(formatNpr(64900), 'Rs 649');
	assert.equal(formatNpr(105050), 'Rs 1,050.50');
	assert.equal(formatNpr(-2500), '-Rs 25');
	assert.equal(formatNpr(225000, 'ne'), 'रु २,२५०');
});

test('parseRupees and parseQty reject bad input', () => {
	assert.equal(parseRupees('1,250.5'), 125050);
	assert.equal(parseRupees('120'), 12000);
	assert.equal(parseRupees('१२०'), 12000);
	assert.equal(parseRupees('12.345'), null);
	assert.equal(parseRupees('-5'), null);
	assert.equal(parseRupees('abc'), null);
	assert.equal(parseRupees(''), null);
	assert.equal(parseQty('0.5'), 0.5);
	assert.equal(parseQty('0'), null);
	assert.equal(parseQty('1.2345'), null);
	assert.equal(formatQty(2.5), '2.5');
});

test('Nepal day boundaries', () => {
	const { start, end } = nptDayRange('2026-12-10');
	assert.equal(new Date(start).toISOString(), '2026-12-09T18:15:00.000Z');
	assert.equal(end - start, 86_400_000);
	assert.equal(todayNpt(new Date('2026-12-10T18:15:00Z')), '2026-12-11');
	assert.ok(isOnNptDay('2026-12-10T05:00:00Z', '2026-12-10'));
	assert.ok(!isOnNptDay('2026-12-10T19:00:00Z', '2026-12-10'));
});

const inv = (over: Partial<Invoice>): Invoice => ({
	id: 'i', number: 'T-1', status: 'ISSUED', issuedAt: '2026-12-10T05:00:00Z', customer: null,
	subtotalPaisa: 0, discountPaisa: 0, vatPaisa: 0, totalPaisa: 0, paidPaisa: 0, duePaisa: 0, note: null,
	lines: [], payments: [], voidedAt: null, voidReason: null, ...over
});

test('offline overlays: stock and customer balance reflect pending work only', () => {
	const pending = inv({
		pending: true, customer: { id: 'c1', name: 'Hari', phone: null }, duePaisa: 17500,
		lines: [{ itemId: 'rice', name: 'Rice', unit: 'kg', qty: 2.5, unitPricePaisa: 15000, lineTotalPaisa: 37500 }]
	});
	const synced = inv({ id: 'j', customer: { id: 'c1', name: 'Hari', phone: null }, duePaisa: 99999,
		lines: [{ itemId: 'rice', name: 'Rice', unit: 'kg', qty: 9, unitPricePaisa: 1, lineTotalPaisa: 9 }] });
	const voided = inv({ id: 'k', pending: true, status: 'VOID', customer: { id: 'c1', name: 'Hari', phone: null }, duePaisa: 5000 });
	assert.equal(pendingStockOut([pending, synced, voided]).get('rice'), 2.5);

	const ops: OutboxOp[] = [
		{ opId: 'a', type: 'payment.create', payload: { customerId: 'c1', amountPaisa: 5000 }, clientCreatedAt: '', status: 'pending', attempts: 0 },
		{ opId: 'b', type: 'payment.create', payload: { customerId: 'c1', amountPaisa: 9999 }, clientCreatedAt: '', status: 'failed', attempts: 1 }
	];
	assert.equal(pendingBalanceDelta([pending, synced, voided], ops).get('c1'), 17500 - 5000);
});

test('local daily summary skips voided invoices and voided payments', () => {
	const mk = (id: string, total: number, paid: number, status: 'ISSUED' | 'VOID' = 'ISSUED') =>
		inv({ id, status, totalPaisa: total, paidPaisa: paid, duePaisa: total - paid,
			payments: paid ? [{ id: id + 'p', method: 'CASH', amountPaisa: paid, reference: null, receivedAt: '2026-12-10T05:00:00Z', voidedAt: null }] : [] });
	const s = summarizeLocal([mk('a', 10000, 10000), mk('b', 5000, 2000), mk('c', 7000, 7000, 'VOID'), inv({ id: 'old', issuedAt: '2026-12-01T05:00:00Z', totalPaisa: 99 })], '2026-12-10');
	assert.equal(s.invoiceCount, 2);
	assert.equal(s.salesPaisa, 15000);
	assert.equal(s.creditGivenPaisa, 3000);
	assert.equal(s.receivedByMethod.CASH, 12000);
});
