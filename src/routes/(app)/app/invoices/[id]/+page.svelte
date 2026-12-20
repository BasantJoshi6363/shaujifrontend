<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Modal from '$lib/components/Modal.svelte';
	import { api, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatNpr, formatQty } from '$lib/money';
	import { formatDateTime } from '$lib/time';
	import { toast } from '$lib/toast.svelte';
	import type { Invoice } from '$lib/types';

	const lang = $derived(i18n.lang);
	const id = $derived(page.params.id);
	let fetched = $state<Invoice | null>(null);
	let missing = $state(false);
	let thermal = $state(false);
	let voidOpen = $state(false);
	let reason = $state('');
	let busy = $state(false);

	const inv = $derived(data.invoices.find((i) => i.id === id) ?? fetched);

	onMount(async () => {
		try {
			thermal = localStorage.getItem('shauji_paper') === '80mm';
		} catch {
			/* ignore */
		}
		if (!data.invoices.some((i) => i.id === id)) {
			try {
				fetched = (await api.get<{ invoice: Invoice }>(`/stores/${auth.storeId}/invoices/${id}`)).invoice;
			} catch (e) {
				missing = true;
				void e;
			}
		}
	});

	function setPaper(v: boolean) {
		thermal = v;
		try {
			localStorage.setItem('shauji_paper', v ? '80mm' : 'a4');
		} catch {
			/* ignore */
		}
	}

	async function doVoid() {
		if (reason.trim().length < 3) return toast.error(t('Write a short reason'));
		busy = true;
		try {
			await api.post(`/stores/${auth.storeId}/invoices/${id}/void`, { reason: reason.trim() });
			await data.syncNow();
			voidOpen = false;
			toast.ok(t('Bill voided'));
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	{#if thermal}
		{@html '<style>@page{size:80mm auto;margin:3mm}</style>'}
	{:else}
		{@html '<style>@page{size:A4;margin:12mm}</style>'}
	{/if}
</svelte:head>

{#if !inv}
	<p class="muted">{missing ? t('Bill not found.') : t('Loading…')}</p>
	<a class="btn" href="/app/invoices">{t('Back')}</a>
{:else}
	<div class="stack">
		<div class="row-wrap noprint">
			<a class="btn btn-sm" href="/app/invoices"><Icon name="back" size={16} />{t('Back')}</a>
			<span class="grow"></span>
			<div class="tabs">
				<button class="chip" class:active={!thermal} onclick={() => setPaper(false)}>A4</button>
				<button class="chip" class:active={thermal} onclick={() => setPaper(true)}>80mm</button>
			</div>
			<button class="btn btn-primary" onclick={() => window.print()}><Icon name="print" size={18} />{t('Print / Save as PDF')}</button>
		</div>

		{#if inv.pending && !inv.failed}<div class="alert noprint">{t('This bill is saved on this device and waiting to sync. The final bill number is assigned when it syncs.')}</div>{/if}
		{#if inv.failed}<div class="alert error noprint">{t('The server did not accept this bill. Open Settings > App to review it.')}</div>{/if}

		<article class="receipt" class:thermal>
			<div class="center" style="margin-bottom: 12px">
				<h2 style="margin: 0">{data.store?.name}</h2>
				<div class="small">{data.store?.address}</div>
				<div class="small">{data.store?.phone}{#if data.store?.panNumber} · PAN {data.store.panNumber}{/if}</div>
			</div>
			<div class="row between small" style="margin-bottom: 8px">
				<div><b>{inv.pending ? t('Draft') : t('Bill')} {inv.number}</b>{#if inv.status === 'VOID'} <span class="badge err">{t('VOID')}</span>{/if}</div>
				<div>{formatDateTime(inv.issuedAt, lang)}</div>
			</div>
			{#if inv.customer}<div class="small" style="margin-bottom: 8px">{t('Customer')}: <b>{inv.customer.name}</b>{#if inv.customer.phone} · {inv.customer.phone}{/if}</div>{/if}
			<table>
				<thead><tr><th>{t('Item')}</th><th class="num">{t('Qty')}</th><th class="num">{t('Rate')}</th><th class="num">{t('Amount')}</th></tr></thead>
				<tbody>
					{#each inv.lines as l}
						<tr><td>{l.name}</td><td class="num">{formatQty(l.qty, lang)} {l.unit}</td><td class="num">{formatNpr(l.unitPricePaisa, lang)}</td><td class="num">{formatNpr(l.lineTotalPaisa, lang)}</td></tr>
					{/each}
				</tbody>
			</table>
			<div class="stack" style="gap: 2px; margin-top: 10px">
				{#if inv.discountPaisa > 0 || inv.vatPaisa > 0}
					<div class="row between"><span>{t('Subtotal')}</span><span>{formatNpr(inv.subtotalPaisa, lang)}</span></div>
				{/if}
				{#if inv.discountPaisa > 0}<div class="row between"><span>{t('Discount')}</span><span>-{formatNpr(inv.discountPaisa, lang)}</span></div>{/if}
				{#if inv.vatPaisa > 0}<div class="row between"><span>{t('VAT 13%')}</span><span>{formatNpr(inv.vatPaisa, lang)}</span></div>{/if}
				<div class="row between" style="font-size: 1.2em"><b>{t('Total')}</b><b>{formatNpr(inv.totalPaisa, lang)}</b></div>
				{#each inv.payments as p}<div class="row between small"><span>{t('Paid')} ({p.method})</span><span>{formatNpr(p.amountPaisa, lang)}</span></div>{/each}
				{#if inv.duePaisa > 0}<div class="row between bold"><span>{t('Balance due')}</span><span>{formatNpr(inv.duePaisa, lang)}</span></div>{/if}
			</div>
			{#if inv.voidReason}<p class="small" style="margin-top: 10px">{t('Voided')}: {inv.voidReason}</p>{/if}
			<p class="center small" style="margin-top: 16px">{t('Thank you for shopping with us!')}</p>
		</article>

		{#if auth.isManager && inv.status === 'ISSUED' && !inv.pending}
			<button class="btn noprint danger" disabled={!data.online} onclick={() => (voidOpen = true)}>{t('Void this bill')}</button>
		{/if}
	</div>

	<Modal open={voidOpen} title={t('Void this bill')} onclose={() => (voidOpen = false)}>
		<div class="stack">
			<p class="muted">{t('Stock is returned and the customer’s credit is reversed. This cannot be undone.')}</p>
			<label class="field"><span>{t('Reason')}</span><input class="input" maxlength="200" bind:value={reason} /></label>
			<button class="btn btn-danger" disabled={busy} onclick={doVoid}>{t('Void bill')}</button>
		</div>
	</Modal>
{/if}
