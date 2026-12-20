<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { api, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { t } from '$lib/i18n.svelte';
	import { imageFileToBase64 } from '$lib/image';
	import { qrs } from '$lib/qr.svelte';
	import { toast } from '$lib/toast.svelte';

	let provider = $state('ESEWA');
	let label = $state('');
	let accountName = $state('');
	let busy = $state(false);

	async function upload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		busy = true;
		try {
			const imageBase64 = await imageFileToBase64(file);
			const nice = label.trim() || (provider === 'BANK' ? 'Bank' : provider[0] + provider.slice(1).toLowerCase());
			await api.post(`/stores/${auth.storeId}/payment-qrs`, { provider, label: nice, imageBase64, ...(accountName.trim() ? { accountName: accountName.trim() } : {}) });
			label = accountName = '';
			await qrs.refresh();
			toast.ok(t('QR saved'));
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}

	async function remove(id: string) {
		if (!confirm(t('Delete this QR code?'))) return;
		try {
			await api.del(`/stores/${auth.storeId}/payment-qrs/${id}`);
			qrs.list = qrs.list.filter((q) => q.id !== id);
			await data.cacheSet('qrs', qrs.list);
		} catch (err) {
			toast.error(errorMessage(err));
		}
	}
</script>

<div class="stack">
	<p class="muted">{t('Your QR codes are shown full screen when a customer pays by QR. They are also kept on this device so they work offline.')}</p>
	<div class="grid-auto">
		{#each qrs.list as q (q.id)}
			<div class="card stack" style="gap: 6px; padding: 10px">
				<img class="qr-img" src={q.dataUrl} alt={q.label} />
				<b>{q.label}</b>{#if q.accountName}<span class="muted small">{q.accountName}</span>{/if}
				{#if auth.isManager}<button class="btn btn-sm danger" disabled={!data.online} onclick={() => remove(q.id)}>{t('Delete')}</button>{/if}
			</div>
		{:else}
			<p class="muted">{t('No QR codes yet.')}</p>
		{/each}
	</div>
	{#if auth.isManager}
		<div class="card stack">
			<h3>{t('Add a QR code')}</h3>
			<div class="grid-2">
				<label class="field"><span>{t('Type')}</span>
					<select class="input" bind:value={provider}><option value="ESEWA">eSewa</option><option value="FONEPAY">Fonepay</option><option value="KHALTI">Khalti</option><option value="BANK">{t('Bank')}</option><option value="OTHER">{t('Other')}</option></select>
				</label>
				<label class="field"><span>{t('Label (optional)')}</span><input class="input" maxlength="60" bind:value={label} /></label>
			</div>
			<label class="field"><span>{t('Account name (optional)')}</span><input class="input" maxlength="80" bind:value={accountName} /></label>
			<label class="btn btn-primary" class:disabled={busy || !data.online}><Icon name="plus" size={18} />{t('Choose QR image')}<input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" disabled={busy || !data.online} onchange={upload} /></label>
			{#if !data.online}<p class="muted small">{t('Connect to the internet to add a QR code.')}</p>{/if}
		</div>
	{/if}
</div>
