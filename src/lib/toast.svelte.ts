export interface Toast {
	id: number;
	kind: 'ok' | 'error' | 'info';
	text: string;
}

class Toasts {
	list = $state<Toast[]>([]);
	private n = 0;
	show(text: string, kind: Toast['kind'] = 'ok', ms = 3500) {
		const id = ++this.n;
		this.list.push({ id, kind, text });
		setTimeout(() => (this.list = this.list.filter((t) => t.id !== id)), ms);
	}
	ok = (text: string) => this.show(text, 'ok');
	error = (text: string) => this.show(text, 'error', 6000);
	info = (text: string) => this.show(text, 'info');
}
export const toast = new Toasts();
