<script lang="ts">
	import { api, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { t } from '$lib/i18n.svelte';
	import { toast } from '$lib/toast.svelte';

	const s = $derived(data.store);
	let name = $state('');
	let phone = $state('');
	let address = $state('');
	let pan = $state('');
	let vat = $state(false);
	let inventory = $state(false);
	let busy = $state(false);
	let loadedFor = '';

	$effect(() => {
		if (s && loadedFor !== s.id) {
			loadedFor = s.id;
			name = s.name; phone = s.phone; address = s.address; pan = s.panNumber ?? ''; vat = s.vatEnabled; inventory = s.inventoryEnabled;
		}
	});

	async function save() {
		busy = true;
		try {
			await api.patch(`/stores/${auth.storeId}`, {
				name: name.trim(), phone: phone.replace(/[\s-]/g, ''), address: address.trim(),
				panNumber: pan.trim() ? pan.trim() : null, vatEnabled: vat, inventoryEnabled: inventory
			});
			await data.syncNow();
			toast.ok(t('Saved'));
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
</script>

<div class="panel">
	<h2>{t('Shop')}</h2>
	<div class="form-grid" style="margin-top: 18px">
		<label class="field"><span>{t('Shop name')}</span><input class="input" bind:value={name} disabled={!auth.isManager} /></label>
		<label class="field"><span>{t('Shop phone')}</span><input class="input" inputmode="tel" bind:value={phone} disabled={!auth.isManager} /></label>
		<label class="field"><span>{t('Address')}</span><input class="input" bind:value={address} disabled={!auth.isManager} /></label>
		<label class="field"><span>{t('PAN number (optional)')}</span><input class="input" inputmode="numeric" maxlength="9" bind:value={pan} disabled={!auth.isManager} /></label>
		<label class="check"><input type="checkbox" bind:checked={vat} disabled={!auth.isManager} /> {t('Add 13% VAT to my bills')}</label>
		<label class="check"><input type="checkbox" bind:checked={inventory} disabled={!auth.isManager} /> {t('Manage stock (inventory)')}</label>
	</div>
	{#if auth.isManager}
		<div class="panel-actions"><button class="btn btn-primary" disabled={busy || !data.online} onclick={save}>{t('Save changes')}</button></div>
		{#if !data.online}<p class="muted small" style="text-align: right">{t('Connect to the internet to change settings.')}</p>{/if}
	{/if}
</div>
