<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { api, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { t } from '$lib/i18n.svelte';
	import { toast } from '$lib/toast.svelte';

	const email = $derived(page.url.searchParams.get('email') ?? '');
	let code = $state('');
	let busy = $state(false);
	let error = $state('');
	let cooldown = $state(60);
	let timer: ReturnType<typeof setInterval>;

	onMount(() => {
		timer = setInterval(() => (cooldown = Math.max(0, cooldown - 1)), 1000);
	});
	onDestroy(() => clearInterval(timer));

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			await auth.verifyEmail(email, code.trim());
			await goto('/app', { replaceState: true });
		} catch (err) {
			error = errorMessage(err);
		} finally {
			busy = false;
		}
	}

	async function resend() {
		try {
			await api.publicPost('/auth/resend-code', { email });
			cooldown = 60;
			toast.ok(t('A new code was sent if the account exists.'));
		} catch (err) {
			toast.error(errorMessage(err));
		}
	}
</script>

<h1>{t('Check your email')}</h1>
<p class="muted">{t('We sent a 6-digit code to')} <b>{email}</b>.</p>
<form class="stack" onsubmit={submit}>
	<label class="field">
		<span>{t('6-digit code')}</span>
		<input class="input" style="font-size: 1.6rem; letter-spacing: .4em; text-align: center" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{'{6}'}" required bind:value={code} />
	</label>
	{#if error}<div class="alert error" role="alert">{error}</div>{/if}
	<button class="btn btn-primary btn-lg" disabled={busy || code.trim().length !== 6}>{busy ? t('Please wait…') : t('Verify and continue')}</button>
</form>
<p class="center">
	<button class="btn btn-ghost" disabled={cooldown > 0} onclick={resend}>
		{cooldown > 0 ? t('Send a new code in {n}s', { n: cooldown }) : t('Send a new code')}
	</button>
</p>
