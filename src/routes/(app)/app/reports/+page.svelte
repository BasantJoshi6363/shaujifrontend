<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { goto } from '$app/navigation';
	import { api, errorMessage, isNetworkError } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatNpr } from '$lib/money';
	import { todayNpt } from '$lib/time';

	interface Daily {
		date: string; invoiceCount: number; salesPaisa: number; discountPaisa: number; vatPaisa: number; creditGivenPaisa: number;
		creditCollectedPaisa: number; receivedByMethod: Record<string, number>; lowStockCount: number | null;
	}
	interface Receivables { totalOutstandingPaisa: number; customerCount: number; customers: { id: string; name: string; phone: string | null; balancePaisa: number }[] }

	const lang = $derived(i18n.lang);
	let date = $state(todayNpt());
	let daily = $state<Daily | null>(null);
	let rec = $state<Receivables | null>(null);
	let error = $state('');

	$effect(() => {
		if (!auth.isManager) {
			void goto('/app', { replaceState: true });
			return;
		}
		const d = date;
		error = '';
		api.get<Daily>(`/stores/${auth.storeId}/reports/daily?date=${d}`).then((r) => (daily = r), (e) => (error = isNetworkError(e) ? t('Reports need an internet connection.') : errorMessage(e)));
		api.get<Receivables>(`/stores/${auth.storeId}/reports/receivables`).then((r) => (rec = r), () => {});
	});
</script>

<div class="stack-lg">
	<div class="page-head"><h1>{t('Reports')}</h1><div class="actions"><input class="input" type="date" style="width: auto" bind:value={date} max={todayNpt()} /></div></div>
	{#if error}<div class="alert"><Icon name="alert" /><span>{error}</span></div>{/if}
	{#if daily}
		<div class="stats">
			<div class="stat"><div><div class="label">{t('Sales')}</div><div class="value">{formatNpr(daily.salesPaisa, lang)}</div></div><span class="stat-icon"><Icon name="wallet" /></span></div>
			<div class="stat"><div><div class="label">{t('Bills')}</div><div class="value">{daily.invoiceCount}</div></div><span class="stat-icon"><Icon name="receipt" /></span></div>
			<div class="stat"><div><div class="label">{t('Given on credit')}</div><div class="value">{formatNpr(daily.creditGivenPaisa, lang)}</div></div><span class="stat-icon"><Icon name="book" /></span></div>
			<div class="stat"><div><div class="label">{t('Old udhaar collected')}</div><div class="value ok">{formatNpr(daily.creditCollectedPaisa, lang)}</div></div><span class="stat-icon"><Icon name="ok" /></span></div>
		</div>
		<div class="card">
			<h3>{t('Money received')}</h3>
			{#each Object.entries(daily.receivedByMethod) as [m, a]}<div class="row between" style="padding: 6px 0"><span>{m}</span><b>{formatNpr(a, lang)}</b></div>{:else}<p class="muted">{t('Nothing received on this day.')}</p>{/each}
		</div>
		{#if daily.vatPaisa > 0 || daily.discountPaisa > 0}
			<div class="card"><div class="row between"><span>{t('VAT collected')}</span><b>{formatNpr(daily.vatPaisa, lang)}</b></div><div class="row between"><span>{t('Discounts given')}</span><b>{formatNpr(daily.discountPaisa, lang)}</b></div></div>
		{/if}
		{#if daily.lowStockCount}<a class="alert" href="/app/items"><Icon name="alert" /><span>{t('{n} items are running low', { n: daily.lowStockCount })}</span></a>{/if}
	{/if}
	{#if rec}
		<div class="card flat">
			<div class="card-head"><h3>{t('Who owes you')}</h3><b class="danger">{formatNpr(rec.totalOutstandingPaisa, lang)}</b></div>
			<div class="table-wrap">
				<table class="table">
					<thead><tr><th>{t('Customer')}</th><th class="num right">{t('Amount')}</th></tr></thead>
					<tbody>
						{#each rec.customers as c (c.id)}
							<tr class="click"><td><a class="cover bold" href="/app/customers/{c.id}">{c.name}</a></td><td class="num danger">{formatNpr(c.balancePaisa, lang)}</td></tr>
						{:else}
							<tr><td colspan="2" class="muted">{t('Nobody owes you money.')}</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}
</div>
