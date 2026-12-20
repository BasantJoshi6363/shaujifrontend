<script lang="ts">
	import { goto } from '$app/navigation';
	import { api, errorMessage } from '$lib/api';
	import { t } from '$lib/i18n.svelte';

	let name = $state('');
	let email = $state('');
	let phone = $state('');
	let password = $state('');
	let busy = $state(false);
	let error = $state('');

	const pwOk = $derived(password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password));

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!pwOk) {
			error = t('Password needs at least 8 characters with a letter and a number.');
			return;
		}
		busy = true;
		error = '';
		try {
			const cleanPhone = phone.replace(/[\s-]/g, '');
			await api.publicPost('/auth/register', {
				name: name.trim(),
				email: email.trim().toLowerCase(),
				password,
				...(cleanPhone ? { phone: cleanPhone } : {})
			});
			await goto(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
		} catch (err) {
			error = errorMessage(err);
		} finally {
			busy = false;
		}
	}
</script>

<h1>{t('Create your free account')}</h1>
<p class="muted">{t('1 month free. No card needed.')}</p>
<form class="stack" onsubmit={submit}>
	<label class="field"><span>{t('Your name')}</span><input class="input" autocomplete="name" required minlength="2" maxlength="80" bind:value={name} /></label>
	<label class="field"><span>{t('Email')}</span><input class="input" type="email" autocomplete="email" required bind:value={email} /></label>
	<label class="field"><span>{t('Mobile number (optional)')}</span><input class="input" inputmode="tel" autocomplete="tel" placeholder="98XXXXXXXX" bind:value={phone} /></label>
	<label class="field">
		<span>{t('Password')}</span>
		<input class="input" type="password" autocomplete="new-password" required minlength="8" bind:value={password} />
		<span class="hint" class:ok={pwOk}>{t('At least 8 characters, with a letter and a number')}</span>
	</label>
	{#if error}<div class="alert error" role="alert">{error}</div>{/if}
	<button class="btn btn-primary btn-lg" disabled={busy}>{busy ? t('Please wait…') : t('Create account')}</button>
</form>
<p class="center">{t('Already have an account?')} <a href="/login">{t('Log in')}</a></p>
