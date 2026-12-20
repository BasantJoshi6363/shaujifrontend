<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { api, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { t } from '$lib/i18n.svelte';

	let status = $state<'working' | 'done' | 'error'>('working');
	let message = $state('');

	onMount(async () => {
		const token = page.url.searchParams.get('token') ?? '';
		await auth.init();
		if (!auth.user) {
			await goto(`/login?next=${encodeURIComponent('/accept-invite?token=' + token)}`, { replaceState: true });
			return;
		}
		try {
			const r = await api.post<{ store: { id: string; name: string } }>('/invites/accept', { token });
			await auth.loadMe();
			auth.pickStore(r.store.id);
			status = 'done';
			message = r.store.name;
			setTimeout(() => goto('/app', { replaceState: true }), 1200);
		} catch (e) {
			status = 'error';
			message = errorMessage(e);
		}
	});
</script>

<h1>{t('Team invitation')}</h1>
{#if status === 'working'}
	<p class="muted">{t('Please wait…')}</p>
{:else if status === 'done'}
	<div class="alert ok">{t('You joined {name}.', { name: message })}</div>
{:else}
	<div class="alert error" role="alert">{message}</div>
	<p><a href="/app">{t('Go to the app')}</a></p>
{/if}
