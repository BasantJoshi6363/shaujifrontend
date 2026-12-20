<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { ApiError, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { t } from '$lib/i18n.svelte';
	import { safeNext } from '$lib/safeNext';

	let email = $state('');
	let password = $state('');
	let busy = $state(false);
	let error = $state('');
	const next = $derived(safeNext(page.url.searchParams.get('next')));

	onMount(async () => {
		await auth.init();
		if (auth.user) await goto(next, { replaceState: true });
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			await auth.login(email.trim().toLowerCase(), password);
			await goto(next, { replaceState: true });
		} catch (err) {
			if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED') {
				await goto(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
			} else error = errorMessage(err);
		} finally {
			busy = false;
		}
	}
</script>

<h1>{t('Log in')}</h1>
<form class="stack" onsubmit={submit}>
	<label class="field"><span>{t('Email')}</span><input class="input" type="email" autocomplete="email" required bind:value={email} /></label>
	<label class="field"><span>{t('Password')}</span><input class="input" type="password" autocomplete="current-password" required bind:value={password} /></label>
	{#if error}<div class="alert error" role="alert">{error}</div>{/if}
	<button class="btn btn-primary btn-lg" disabled={busy}>{busy ? t('Please wait…') : t('Log in')}</button>
</form>
<p class="center">{t('New here?')} <a href="/register">{t('Create a free account')}</a></p>
