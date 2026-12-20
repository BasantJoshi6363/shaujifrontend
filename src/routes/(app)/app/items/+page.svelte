<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { api, errorMessage } from '$lib/api';
	import Modal from '$lib/components/Modal.svelte';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatNpr, formatQty, paisaToRupeeString, parseQty, parseRupees } from '$lib/money';
	import { toast } from '$lib/toast.svelte';
	import type { Item } from '$lib/types';

	const lang = $derived(i18n.lang);
	let q = $state('');
	let editing = $state<Item | null>(null);
	let formOpen = $state(false);
	let stockItem = $state<Item | null>(null);
	let busy = $state(false);

	// form
	let name = $state('');
	let type = $state<'PRODUCT' | 'SERVICE'>('PRODUCT');
	let unit = $state('pcs');
	let price = $state('');
	let cost = $state('');
	let barcode = $state('');
	let track = $state(false);
	let opening = $state('');
	let low = $state('');
	// stock adjustment
	let adjQty = $state('');
	let adjDir = $state<1 | -1>(1);
	let adjReason = $state<'PURCHASE' | 'ADJUSTMENT' | 'RETURN'>('PURCHASE');
	let adjNote = $state('');

	const list = $derived.by(() => {
		const s = q.trim().toLowerCase();
		return data.items
			.filter((i) => i.isActive && (!s || i.name.toLowerCase().includes(s) || i.barcode === q.trim()))
			.sort((a, b) => a.name.localeCompare(b.name));
	});
	const inventoryOn = $derived(data.store?.inventoryEnabled ?? false);

	function openNew() {
		editing = null;
		name = price = cost = barcode = opening = low = '';
		type = 'PRODUCT';
		unit = 'pcs';
		track = inventoryOn;
		formOpen = true;
	}
	function openEdit(i: Item) {
		editing = i;
		name = i.name;
		type = i.type;
		unit = i.unit;
		price = paisaToRupeeString(i.pricePaisa);
		cost = i.costPaisa != null ? paisaToRupeeString(i.costPaisa) : '';
		barcode = i.barcode ?? '';
		track = i.trackStock;
		low = i.lowStock != null ? String(i.lowStock) : '';
		formOpen = true;
	}

	async function save() {
		const p = parseRupees(price);
		const c = cost.trim() ? parseRupees(cost) : null;
		if (!name.trim()) return toast.error(t('Enter the item name'));
		if (p === null) return toast.error(t('Enter a valid price'));
		if (cost.trim() && c === null) return toast.error(t('Enter a valid cost price'));
		const lowQty = low.trim() ? Number(low) : undefined;
		if (lowQty !== undefined && !(lowQty >= 0)) return toast.error(t('Enter a valid low-stock level'));
		busy = true;
		try {
			if (editing) {
				await api.patch(`/stores/${auth.storeId}/items/${editing.id}`, {
					name: name.trim(), unit: unit.trim() || 'pcs', pricePaisa: p, costPaisa: c, barcode: barcode.trim() || null,
					...(editing.trackStock && lowQty !== undefined ? { lowStock: lowQty } : {})
				});
			} else {
				const openQty = opening.trim() ? parseQty(opening) : undefined;
				if (opening.trim() && openQty === null) return toast.error(t('Enter a valid quantity'));
				await api.post(`/stores/${auth.storeId}/items`, {
					name: name.trim(), type, unit: unit.trim() || 'pcs', pricePaisa: p,
					...(c !== null ? { costPaisa: c } : {}), ...(barcode.trim() ? { barcode: barcode.trim() } : {}),
					...(type === 'PRODUCT' && inventoryOn ? { trackStock: track } : {}),
					...(track && type === 'PRODUCT' && openQty ? { openingStock: openQty } : {}),
					...(track && lowQty !== undefined ? { lowStock: lowQty } : {})
				});
			}
			await data.syncNow();
			formOpen = false;
			toast.ok(t('Saved'));
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}

	async function adjust() {
		const qty = parseQty(adjQty);
		if (qty === null) return toast.error(t('Enter a quantity like 1 or 0.5'));
		busy = true;
		try {
			await api.post(`/stores/${auth.storeId}/items/${stockItem!.id}/stock`, {
				qty: qty * adjDir, reason: adjReason, ...(adjNote.trim() ? { note: adjNote.trim() } : {})
			});
			await data.syncNow();
			stockItem = null;
			adjQty = adjNote = '';
			toast.ok(t('Stock updated'));
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}

	async function archive(i: Item) {
		if (!confirm(t('Remove {name} from your item list? Old bills are not affected.', { name: i.name }))) return;
		try {
			await api.patch(`/stores/${auth.storeId}/items/${i.id}`, { isActive: false });
			await data.syncNow();
			formOpen = false;
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}
</script>

<div class="stack-lg">
	<div class="page-head"><h1>{t('Items and services')}</h1>{#if auth.isManager}<div class="actions"><button class="btn btn-primary" disabled={!data.online || !data.canWrite} onclick={openNew}><Icon name="plus" />{t('Add')}</button></div>{/if}</div>
	<div class="search" style="max-width: 420px"><Icon name="search" size={18} /><input class="input" type="search" placeholder={t('Search items')} bind:value={q} /></div>
	{#if auth.isManager && !data.online}<div class="alert">{t('Connect to the internet to add or change items.')}</div>{/if}
	<div class="card flat">
		<ul class="list">
			{#each list as i (i.id)}
				{@const left = data.stockOf(i)}
				<li>
					<button class="list-row" style="padding: 0; border: 0" disabled={!auth.isManager || !data.online} onclick={() => openEdit(i)}>
						<span class="grow"><b>{i.name}</b> {#if i.type === 'SERVICE'}<span class="badge">{t('Service')}</span>{/if}<br /><span class="muted small">{formatNpr(i.pricePaisa, lang)} / {i.unit}{#if i.barcode} · {i.barcode}{/if}</span></span>
						{#if left !== null}<span class="bold" class:danger={left <= (i.lowStock ?? 0)}>{formatQty(left, lang)} {i.unit}</span>{/if}
					</button>
					{#if auth.isManager && i.trackStock && inventoryOn}<button class="btn btn-sm" disabled={!data.online} onclick={() => (stockItem = i)}><Icon name="stock" size={16} />{t('Stock')}</button>{/if}
				</li>
			{:else}
				<li class="muted">{t('No items yet.')}</li>
			{/each}
		</ul>
	</div>
</div>

<Modal open={formOpen} title={editing ? t('Edit item') : t('New item')} onclose={() => (formOpen = false)}>
	<div class="stack">
		{#if !editing}
			<div class="tabs"><button class="chip" class:active={type === 'PRODUCT'} onclick={() => (type = 'PRODUCT')}>{t('Product')}</button><button class="chip" class:active={type === 'SERVICE'} onclick={() => { type = 'SERVICE'; track = false; }}>{t('Service')}</button></div>
		{/if}
		<label class="field"><span>{t('Name')}</span><input class="input" maxlength="120" bind:value={name} /></label>
		<div class="grid-2">
			<label class="field"><span>{t('Selling price (Rs)')}</span><input class="input" inputmode="decimal" bind:value={price} /></label>
			<label class="field"><span>{t('Unit')}</span><input class="input" maxlength="20" placeholder="pcs, kg, litre" bind:value={unit} /></label>
		</div>
		<label class="field"><span>{t('Cost price (Rs), optional')}</span><input class="input" inputmode="decimal" bind:value={cost} /></label>
		<label class="field"><span>{t('Barcode (optional)')}</span><input class="input" maxlength="64" bind:value={barcode} /></label>
		{#if inventoryOn && (editing ? editing.trackStock : type === 'PRODUCT')}
			{#if !editing}<label class="check"><input type="checkbox" bind:checked={track} /> {t('Track stock for this item')}</label>{/if}
			{#if track}
				<div class="grid-2">
					{#if !editing}<label class="field"><span>{t('Opening stock')}</span><input class="input" inputmode="decimal" bind:value={opening} /></label>{/if}
					<label class="field"><span>{t('Warn me at or below')}</span><input class="input" inputmode="decimal" bind:value={low} /></label>
				</div>
			{/if}
		{/if}
		<button class="btn btn-primary" disabled={busy} onclick={save}>{t('Save')}</button>
		{#if editing}<button class="btn btn-ghost danger" onclick={() => archive(editing!)}>{t('Remove item')}</button>{/if}
	</div>
</Modal>

<Modal open={stockItem !== null} title={stockItem ? `${t('Stock')}: ${stockItem.name}` : ''} onclose={() => (stockItem = null)}>
	<div class="stack">
		<div class="tabs"><button class="chip" class:active={adjDir === 1} onclick={() => { adjDir = 1; adjReason = 'PURCHASE'; }}><Icon name="plus" size={16} />{t('Stock in')}</button><button class="chip" class:active={adjDir === -1} onclick={() => { adjDir = -1; adjReason = 'ADJUSTMENT'; }}><Icon name="minus" size={16} />{t('Stock out')}</button></div>
		<label class="field"><span>{t('Quantity')} ({stockItem?.unit})</span><input class="input" inputmode="decimal" bind:value={adjQty} /></label>
		<label class="field"><span>{t('Reason')}</span>
			<select class="input" bind:value={adjReason}>
				{#if adjDir === 1}<option value="PURCHASE">{t('New purchase')}</option><option value="RETURN">{t('Customer return')}</option><option value="ADJUSTMENT">{t('Count correction')}</option>
				{:else}<option value="ADJUSTMENT">{t('Damaged / lost / correction')}</option>{/if}
			</select>
		</label>
		<label class="field"><span>{t('Note (optional)')}</span><input class="input" maxlength="200" bind:value={adjNote} /></label>
		<button class="btn btn-primary" disabled={busy} onclick={adjust}>{t('Update stock')}</button>
	</div>
</Modal>
