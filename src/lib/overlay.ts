import type { Invoice, OutboxOp } from './types';

/**
 * While work is waiting to sync, the screen shows "server value adjusted by pending work",
 * so a sale made offline immediately lowers stock and raises what the customer owes.
 * Once the server accepts it, the pending part disappears and the server value already includes it.
 */

/** itemId -> quantity sold in invoices that have not synced yet. */
export function pendingStockOut(invoices: Invoice[]): Map<string, number> {
	const out = new Map<string, number>();
	for (const inv of invoices) {
		if (!inv.pending || inv.failed || inv.status !== 'ISSUED') continue;
		for (const l of inv.lines) {
			if (l.itemId) out.set(l.itemId, (out.get(l.itemId) ?? 0) + l.qty);
		}
	}
	return out;
}

/** customerId -> change in what the customer owes, from work that has not synced yet. */
export function pendingBalanceDelta(invoices: Invoice[], outbox: OutboxOp[]): Map<string, number> {
	const out = new Map<string, number>();
	const add = (id: string, n: number) => out.set(id, (out.get(id) ?? 0) + n);
	for (const inv of invoices) {
		if (inv.pending && !inv.failed && inv.status === 'ISSUED' && inv.customer) add(inv.customer.id, inv.duePaisa);
	}
	for (const op of outbox) {
		if (op.status !== 'pending' || op.type !== 'payment.create') continue;
		const p = op.payload as { customerId: string; amountPaisa: number };
		add(p.customerId, -p.amountPaisa);
	}
	return out;
}
