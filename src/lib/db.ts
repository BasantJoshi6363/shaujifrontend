/** Tiny promise wrapper around IndexedDB (no libraries). One database per store. */
export type StoreName = 'kv' | 'customers' | 'items' | 'invoices' | 'outbox';

const wrap = <T>(req: IDBRequest<T>): Promise<T> =>
	new Promise((resolve, reject) => {
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});

export class Db {
	private constructor(private db: IDBDatabase) {}

	static open(name: string): Promise<Db> {
		return new Promise((resolve, reject) => {
			const req = indexedDB.open(name, 1);
			req.onupgradeneeded = () => {
				const db = req.result;
				db.createObjectStore('kv', { keyPath: 'key' });
				db.createObjectStore('customers', { keyPath: 'id' });
				db.createObjectStore('items', { keyPath: 'id' });
				db.createObjectStore('invoices', { keyPath: 'id' });
				db.createObjectStore('outbox', { keyPath: 'seq', autoIncrement: true });
			};
			req.onsuccess = () => resolve(new Db(req.result));
			req.onerror = () => reject(req.error);
		});
	}

	private store(name: StoreName, mode: IDBTransactionMode) {
		return this.db.transaction(name, mode).objectStore(name);
	}
	getAll<T>(name: StoreName): Promise<T[]> {
		return wrap(this.store(name, 'readonly').getAll() as IDBRequest<T[]>);
	}
	get<T>(name: StoreName, key: IDBValidKey): Promise<T | undefined> {
		return wrap(this.store(name, 'readonly').get(key) as IDBRequest<T | undefined>);
	}
	async put(name: StoreName, value: unknown): Promise<void> {
		await wrap(this.store(name, 'readwrite').put(value));
	}
	/** Auto-increment stores: returns the generated key. */
	async add(name: StoreName, value: unknown): Promise<number> {
		return (await wrap(this.store(name, 'readwrite').add(value))) as number;
	}
	putMany(name: StoreName, values: unknown[]): Promise<void> {
		if (values.length === 0) return Promise.resolve();
		return new Promise((resolve, reject) => {
			const tx = this.db.transaction(name, 'readwrite');
			const os = tx.objectStore(name);
			for (const v of values) os.put(v);
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
			tx.onabort = () => reject(tx.error);
		});
	}
	async delete(name: StoreName, key: IDBValidKey): Promise<void> {
		await wrap(this.store(name, 'readwrite').delete(key));
	}
	async clear(name: StoreName): Promise<void> {
		await wrap(this.store(name, 'readwrite').clear());
	}
	async kvGet<T>(key: string): Promise<T | undefined> {
		return (await this.get<{ key: string; value: T }>('kv', key))?.value;
	}
	kvSet(key: string, value: unknown): Promise<void> {
		return this.put('kv', { key, value });
	}
	close() {
		this.db.close();
	}
}
