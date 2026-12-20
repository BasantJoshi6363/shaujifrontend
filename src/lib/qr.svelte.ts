import { api, isNetworkError } from './api';
import { auth } from './auth.svelte';
import { data } from './data.svelte';

export interface QrItem {
	id: string;
	provider: 'ESEWA' | 'FONEPAY' | 'KHALTI' | 'BANK' | 'OTHER';
	label: string;
	accountName: string | null;
	/** the image itself, kept on the device so the QR can be shown with no internet */
	dataUrl: string;
}

const toDataUrl = (blob: Blob) =>
	new Promise<string>((resolve, reject) => {
		const r = new FileReader();
		r.onload = () => resolve(r.result as string);
		r.onerror = () => reject(r.error);
		r.readAsDataURL(blob);
	});

class Qrs {
	list = $state<QrItem[]>([]);
	loading = $state(false);

	async load() {
		this.list = (await data.cacheGet<QrItem[]>('qrs')) ?? [];
		await this.refresh();
	}

	async refresh() {
		if (!auth.storeId || !navigator.onLine) return;
		this.loading = true;
		try {
			const res = await api.get<{ qrs: { id: string; provider: QrItem['provider']; label: string; accountName: string | null }[] }>(
				`/stores/${auth.storeId}/payment-qrs`
			);
			const known = new Map(this.list.map((q) => [q.id, q]));
			const next: QrItem[] = [];
			for (const q of res.qrs) {
				const cached = known.get(q.id);
				const dataUrl = cached?.dataUrl ?? (await toDataUrl(await api.blob(`/stores/${auth.storeId}/payment-qrs/${q.id}/image`)));
				next.push({ ...q, dataUrl });
			}
			this.list = next;
			await data.cacheSet('qrs', next);
		} catch (e) {
			if (!isNetworkError(e)) console.warn('QR refresh failed', e);
		} finally {
			this.loading = false;
		}
	}
}
export const qrs = new Qrs();
