import { isOnNptDay } from './time';
import type { Invoice, PaymentMethod } from './types';

export interface LocalSummary {
	invoiceCount: number;
	salesPaisa: number;
	creditGivenPaisa: number;
	receivedByMethod: Partial<Record<PaymentMethod, number>>;
}

/** Quick "today" numbers computed from the invoices on this device (works offline). */
export function summarizeLocal(invoices: Invoice[], date: string): LocalSummary {
	const day = invoices.filter((i) => i.status === 'ISSUED' && isOnNptDay(i.issuedAt, date));
	const receivedByMethod: Partial<Record<PaymentMethod, number>> = {};
	for (const inv of day) {
		for (const p of inv.payments) {
			if (p.voidedAt) continue;
			receivedByMethod[p.method] = (receivedByMethod[p.method] ?? 0) + p.amountPaisa;
		}
	}
	return {
		invoiceCount: day.length,
		salesPaisa: day.reduce((s, i) => s + i.totalPaisa, 0),
		creditGivenPaisa: day.reduce((s, i) => s + i.duePaisa, 0),
		receivedByMethod
	};
}
