<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Modal from '$lib/components/Modal.svelte';
	import { api, errorMessage, isNetworkError } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatNpr, paisaToRupeeString, parseRupees } from '$lib/money';
	import { formatDateTime } from '$lib/time';
	import { toast } from '$lib/toast.svelte';
	import type { PaymentMethod } from '$lib/types';

	interface Entry { id: string; type: 'INVOICE' | 'PAYMENT' | 'REVERSAL'; debitPaisa: number; creditPaisa: number; note: string | null; createdAt: string }

	const lang = $derived(i18n.lang);
	const id = $derived(page.params.id);
	const c = $derived(data.customers.find((x) => x.id === id));
	const bal = $derived(c ? data.balanceOf(c) : 0);
	const invoices = $derived(data.invoices.filter((i) => i.customer?.id === id).slice(0, 20));
	let entries = $state<Entry[] | null>(null);
	let ledgerNote = $state('');
	let payOpen = $state(false);
	let amountText = $state('');
	let method = $state<PaymentMethod>('CASH');
	let reference = $state('');
	let editOpen = $state(false);
	let eName = $state('');
	let ePhone = $state('');
	let eLimit = $state('');

	async function loadLedger() {
		try {
			entries = (await api.get<{ entries: Entry[] }>(`/stores/${auth.storeId}/customers/${id}/ledger?limit=30`)).entries;
			ledgerNote = '';
		} catch (e) {
			ledgerNote = isNetworkError(e) ? t('Connect to the internet to see the full history.') : errorMessage(e);
		}
	}
	onMount(loadLedger);

	function openPay() {
		amountText = bal > 0 ? paisaToRupeeString(bal) : '';
		payOpen = true;
	}
	async function pay() {
		const amount = parseRupees(amountText);
		if (!amount || amount <= 0) return toast.error(t('Enter a valid amount'));
		await data.collectPayment(id!, { method, amountPaisa: amount, reference: reference.trim() || undefined });
		payOpen = false;
		reference = '';
		toast.ok(t('Payment recorded'));
		setTimeout(loadLedger, 1500);
	}

	function waLink(): string | null {
		const digits = (c?.phone ?? '').replace(/\D/g, '');
		if (!digits) return null;
		const num = digits.startsWith('977') ? digits : digits.length === 10 ? '977' + digits : digits;
		const text = t('Namaste {name}, you have {amount} pending at {store}. Please pay when you can. Thank you.', {
			name: c!.name, amount: formatNpr(bal, lang), store: data.store?.name ?? ''
		});
		return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
	}

	function openEdit() {
		eName = c!.name;
		ePhone = c!.phone ?? '';
		eLimit = c!.creditLimitPaisa !== null ? paisaToRupeeString(c!.creditLimitPaisa) : '';
		editOpen = true;
	}
	async function saveEdit() {
		const limit = eLimit.trim() ? parseRupees(eLimit) : null;
		if (eLimit.trim() && limit === null) return toast.error(t('Enter a valid amount'));
		try {
			await api.patch(`/stores/${auth.storeId}/customers/${id}`, {
				name: eName.trim(), phone: ePhone.replace(/[\s-]/g, '') || null,
				...(auth.isManager ? { creditLimitPaisa: limit } : {})
			});
			await data.syncNow();
			editOpen = false;
			toast.ok(t('Saved'));
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}
</script>

{#if !c}
	<p class="muted">{t('Customer not found.')}</p><a class="btn" href="/app/customers">{t('Back')}</a>
{:else}
	<div class="stack-lg">
		<div class="page-head">
			<div class="row" style="gap: 14px">
				<a class="btn btn-icon" href="/app/customers" aria-label={t('Customers')}><Icon name="back" size={22} /></a>
				<div><h1>{c.name}</h1><p>{c.phone ?? t('No phone')}</p></div>
			</div>
			<div class="actions">
				<button class="btn" disabled={!data.online} onclick={openEdit}><Icon name="edit" />{t('Edit')}</button>
				<a class="btn btn-primary" href="/app/sale"><Icon name="plus" />{t('New sale')}</a>
			</div>
		</div>

		<div class="stats">
			<div class="stat"><div><div class="label">{bal >= 0 ? t('Owes you') : t('Advance paid')}</div><div class="value" class:danger={bal > 0} class:ok={bal < 0}>{formatNpr(Math.abs(bal), lang)}</div></div><span class="stat-icon"><Icon name="wallet" /></span></div>
			{#if c.creditLimitPaisa !== null}<div class="stat"><div><div class="label">{t('Credit limit')}</div><div class="value">{formatNpr(c.creditLimitPaisa, lang)}</div></div><span class="stat-icon"><Icon name="ok" /></span></div>{/if}
		</div>

		<div class="cols">
			<div class="stack-lg">
				<div class="card flat">
					<div class="card-head"><h3>{t('Credit book')}</h3></div>
					{#if ledgerNote}<p class="muted small" style="padding: 0 20px">{ledgerNote}</p>{/if}
					<div class="table-wrap">
						<table class="table">
							<thead><tr><th>{t('Date')}</th><th class="num right">{t('Amount')}</th></tr></thead>
							<tbody>
								{#each entries ?? [] as e (e.id)}
									<tr>
										<td><b>{e.note ?? e.type}</b><div class="sub muted small">{formatDateTime(e.createdAt, lang)}</div></td>
										<td class="num">{#if e.debitPaisa > 0}<span class="danger">+{formatNpr(e.debitPaisa, lang)}</span>{/if}{#if e.creditPaisa > 0}<span class="ok">-{formatNpr(e.creditPaisa, lang)}</span>{/if}</td>
									</tr>
								{:else}
									{#if entries}<tr><td colspan="2" class="muted">{t('No entries yet.')}</td></tr>{/if}
								{/each}
							</tbody>
						</table>
					</div>
				</div>

				<div class="card flat">
					<div class="card-head"><h3>{t('Recent bills')}</h3></div>
					<div class="table-wrap">
						<table class="table">
							<thead><tr><th>{t('Bill')}</th><th class="hide-sm">{t('Date')}</th><th class="num right">{t('Amount')}</th></tr></thead>
							<tbody>
								{#each invoices as inv (inv.id)}
									<tr class="click">
										<td><a class="cover bold" href="/app/invoices/{inv.id}">{inv.number}</a>{#if inv.status === 'VOID'} <span class="badge err">{t('Void')}</span>{/if}<div class="sub muted small show-sm">{formatDateTime(inv.issuedAt, lang)}</div></td>
										<td class="hide-sm muted">{formatDateTime(inv.issuedAt, lang)}</td>
										<td class="num">{formatNpr(inv.totalPaisa, lang)}</td>
									</tr>
								{:else}
									<tr><td colspan="3" class="muted">{t('No bills yet.')}</td></tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>
			</div>

			<div class="stack-lg">
				<div class="card center">
					<span class="avatar lg" style="margin: 0 auto 10px">{c.name.slice(0, 1).toUpperCase()}</span>
					<h3 style="margin: 0">{c.name}</h3>
					<div class="muted small">{c.phone ?? t('No phone')}</div>
				</div>
				<div class="dark-card">
					<h3>{t('Collect payment')}</h3>
					<div class="figure"><span>{bal >= 0 ? t('Owes you') : t('Advance paid')}</span><b>{formatNpr(Math.abs(bal), lang)}</b></div>
					<button class="btn btn-accent btn-block" disabled={!data.canWrite} onclick={openPay}>{t('Collect payment')}</button>
				</div>
				{#if (waLink() && bal > 0) || c.phone}
					<div class="card stack">
						{#if waLink() && bal > 0}<a class="btn" href={waLink()} target="_blank" rel="noopener"><Icon name="whatsapp" />{t('WhatsApp reminder')}</a>{:else if c.phone}<a class="btn" href="tel:{c.phone}"><Icon name="phone" />{t('Call')}</a>{/if}
					</div>
				{/if}
			</div>
		</div>
	</div>

	<Modal open={payOpen} title={t('Collect payment')} onclose={() => (payOpen = false)}>
		<div class="stack">
			<label class="field"><span>{t('Amount (Rs)')}</span><input class="input" inputmode="decimal" bind:value={amountText} /></label>
			<label class="field"><span>{t('Paid by')}</span>
				<select class="input" bind:value={method}><option value="CASH">{t('Cash')}</option><option value="ESEWA">eSewa</option><option value="FONEPAY">Fonepay</option><option value="KHALTI">Khalti</option><option value="BANK">{t('Bank')}</option><option value="OTHER">{t('Other')}</option></select>
			</label>
			{#if method !== 'CASH'}<label class="field"><span>{t('Reference / transaction ID (optional)')}</span><input class="input" maxlength="100" bind:value={reference} /></label>{/if}
			<button class="btn btn-primary btn-lg" onclick={pay}>{t('Save payment')}</button>
		</div>
	</Modal>

	<Modal open={editOpen} title={t('Edit customer')} onclose={() => (editOpen = false)}>
		<div class="stack">
			<label class="field"><span>{t('Name')}</span><input class="input" maxlength="80" bind:value={eName} /></label>
			<label class="field"><span>{t('Phone')}</span><input class="input" inputmode="tel" bind:value={ePhone} /></label>
			{#if auth.isManager}<label class="field"><span>{t('Credit limit (Rs), empty = no limit')}</span><input class="input" inputmode="decimal" bind:value={eLimit} /></label>{/if}
			<button class="btn btn-primary" onclick={saveEdit}>{t('Save')}</button>
		</div>
	</Modal>
{/if}
