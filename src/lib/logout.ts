import { goto } from '$app/navigation';
import { auth } from '$lib/auth.svelte';
import { data } from '$lib/data.svelte';
import { t } from '$lib/i18n.svelte';

/** Signs out. Waits for unsynced work first and asks before leaving anything behind. */
export async function logout(): Promise<void> {
	if (data.pendingCount > 0) {
		await data.syncNow();
		if (data.pendingCount > 0 && !confirm(t('{n} items are not synced yet. Log out anyway? They stay on this device and will sync when you log in again.', { n: data.pendingCount }))) return;
	}
	await auth.logout();
	data.close();
	await goto('/login', { replaceState: true });
}
