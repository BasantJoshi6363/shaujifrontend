<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { api, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { imageFileToBase64 } from '$lib/image';
	import { t } from '$lib/i18n.svelte';
	import { toast } from '$lib/toast.svelte';
	import type { StoreType } from '$lib/types';

	interface TypeInfo { type: StoreType; label: string; defaults: { inventoryEnabled: boolean } }
	const icons: Record<string, string> = { GENERAL_STORE: 'cart', CLOTHES_STORE: 'clothes', BEAUTY_PARLOUR: 'beauty', GYM: 'gym', OTHER: 'store' };

	let step = $state(0);
	let types = $state<TypeInfo[]>([]);
	let type = $state<StoreType | null>(null);
	let name = $state('');
	let phone = $state('');
	let address = $state('');
	let pan = $state('');
	let vat = $state(false);
	let inventory = $state(false);
	let qrs = $state<{ provider: string; label: string; base64: string }[]>([]);
	let qrProvider = $state('ESEWA');
	let busy = $state(false);
	let error = $state('');

	onMount(async () => {
		try {
			types = (await api.publicGet<{ types: TypeInfo[] }>('/stores/types')).types;
		} catch (e) {
			error = errorMessage(e);
		}
	});

	function pickType(ti: TypeInfo) {
		type = ti.type;
		inventory = ti.defaults.inventoryEnabled;
		step = 1;
	}

	function detailsOk() {
		error = '';
		if (name.trim().length < 2) return (error = t('Enter your shop name')), false;
		if (!/^\+?\d{7,15}$/.test(phone.replace(/[\s-]/g, ''))) return (error = t('Enter a valid phone number')), false;
		if (address.trim().length < 2) return (error = t('Enter your shop address')), false;
		if (pan.trim() && !/^\d{9}$/.test(pan.trim())) return (error = t('PAN must be 9 digits')), false;
		return true;
	}

	async function addQr(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		try {
			qrs = [...qrs, { provider: qrProvider, label: qrProvider === 'BANK' ? 'Bank' : qrProvider[0] + qrProvider.slice(1).toLowerCase(), base64: await imageFileToBase64(file) }];
		} catch (err) {
			toast.error(errorMessage(err));
		}
	}

	async function finish() {
		busy = true;
		error = '';
		try {
			const res = await api.post<{ store: { id: string } }>('/stores', {
				name: name.trim(), type, phone: phone.replace(/[\s-]/g, ''), address: address.trim(),
				...(pan.trim() ? { panNumber: pan.trim() } : {}), vatEnabled: vat, inventoryEnabled: inventory
			});
			for (const q of qrs) {
				try {
					await api.post(`/stores/${res.store.id}/payment-qrs`, { provider: q.provider, label: q.label, imageBase64: q.base64 });
				} catch (e) {
					toast.error(errorMessage(e));
				}
			}
			await auth.loadMe();
			auth.pickStore(res.store.id);
			await goto('/app', { replaceState: true });
		} catch (e) {
			error = errorMessage(e);
		} finally {
			busy = false;
		}
	}
</script>

<div style="max-width: 560px; margin: 0 auto">
	<p class="muted small">{t('Step {a} of {b}', { a: step + 1, b: 4 })}</p>

	{#if step === 0}
		<h1>{t('What kind of business do you run?')}</h1>
		<div class="grid-2">
			{#each types as ti}
				<button class="tile type-tile" onclick={() => pickType(ti)}>
					<Icon name={icons[ti.type] ?? 'store'} size={32} /><span class="name">{t(ti.label)}</span>
				</button>
			{/each}
		</div>
		{#if error}<div class="alert error" style="margin-top: 12px">{error}</div>{/if}
	{:else if step === 1}
		<h1>{t('About your shop')}</h1>
		<div class="stack">
			<label class="field"><span>{t('Shop name')}</span><input class="input" maxlength="80" bind:value={name} /></label>
			<label class="field"><span>{t('Shop phone')}</span><input class="input" inputmode="tel" bind:value={phone} /></label>
			<label class="field"><span>{t('Address')}</span><input class="input" maxlength="200" bind:value={address} /></label>
			<label class="field"><span>{t('PAN number (optional)')}</span><input class="input" inputmode="numeric" maxlength="9" bind:value={pan} /></label>
			<label class="check"><input type="checkbox" bind:checked={vat} /> <span>{t('Add 13% VAT to my bills')}</span></label>
			{#if error}<div class="alert error">{error}</div>{/if}
			<div class="grid-2"><button class="btn" onclick={() => (step = 0)}>{t('Back')}</button><button class="btn btn-primary" onclick={() => detailsOk() && (step = 2)}>{t('Next')}</button></div>
		</div>
	{:else if step === 2}
		<h1>{t('Do you want to manage stock?')}</h1>
		<p class="muted">{t('You can change this later in Settings.')}</p>
		<div class="grid-2">
			<button class="tile" class:pick={inventory} onclick={() => (inventory = true)}><span class="name row"><Icon name="stock" size={18} />{t('Yes, track stock')}</span><span class="muted small">{t('See how many are left and get low-stock alerts')}</span></button>
			<button class="tile" class:pick={!inventory} onclick={() => (inventory = false)}><span class="name row"><Icon name="flash" size={18} />{t('No, just billing')}</span><span class="muted small">{t('Simple and fast. Add stock later if you want.')}</span></button>
		</div>
		<div class="grid-2" style="margin-top: 16px"><button class="btn" onclick={() => (step = 1)}>{t('Back')}</button><button class="btn btn-primary" onclick={() => (step = 3)}>{t('Next')}</button></div>
	{:else}
		<h1>{t('Payment QR codes')}</h1>
		<p class="muted">{t('Add your eSewa, Fonepay or bank QR to show it to customers at the counter. You can skip this and add it later.')}</p>
		<div class="stack">
			<div class="row">
				<select class="input" bind:value={qrProvider} style="max-width: 160px">
					<option value="ESEWA">eSewa</option><option value="FONEPAY">Fonepay</option><option value="KHALTI">Khalti</option><option value="BANK">Bank</option><option value="OTHER">{t('Other')}</option>
				</select>
				<label class="btn grow"><Icon name="plus" size={18} />{t('Choose QR image')}<input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" onchange={addQr} /></label>
			</div>
			{#each qrs as q, i}
				<div class="row card" style="padding: 8px"><img alt="" src="data:image/*;base64,{q.base64}" style="width: 56px; height: 56px; object-fit: contain" /><b class="grow">{q.label}</b><button class="btn btn-sm" onclick={() => (qrs = qrs.filter((_, j) => j !== i))} aria-label={t('Delete')}><Icon name="x" size={16} /></button></div>
			{/each}
			{#if error}<div class="alert error">{error}</div>{/if}
			<div class="grid-2"><button class="btn" onclick={() => (step = 2)}>{t('Back')}</button><button class="btn btn-primary" disabled={busy} onclick={finish}>{busy ? t('Please wait…') : qrs.length ? t('Finish') : t('Skip and finish')}</button></div>
		</div>
	{/if}
</div>
