<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatNpr, toNeDigits } from '$lib/money';
	import { summarizeLocal } from '$lib/summary';
	import { formatDateTime, todayNpt } from '$lib/time';

	const lang = $derived(i18n.lang);
	const today = $derived(todayNpt());
	const s = $derived(summarizeLocal(data.invoices, today));
	const owed = $derived(data.customers.reduce((sum, c) => Math.max(0, data.balanceOf(c)) + sum, 0));
	const lowItems = $derived(
		data.store?.inventoryEnabled
			? data.items.filter((i) => i.isActive && i.trackStock && (data.stockOf(i) ?? 0) <= (i.lowStock ?? 0))
			: []
	);
	const recent = $derived(data.invoices.slice(0, 5));
	const n = (x: number) => (lang === 'ne' ? toNeDigits(String(x)) : String(x));
</script>

<div class="stack-lg">
	<div class="page-head">
		<div>
			<h1>{t('Hello, {name}', { name: auth.user?.name.split(' ')[0] ?? '' })}</h1>
			<p>{t('Here is how your shop is doing today.')}</p>
		</div>
		<div class="actions">
			<a class="btn" href="/app/customers?filter=owes"><Icon name="wallet" />{t('Collect payment')}</a>
			<a class="btn btn-primary" href="/app/sale" class:disabled={!data.canWrite}><Icon name="plus" />{t('New sale')}</a>
		</div>
	</div>

	{#if data.failedOps.length}
		<div class="alert error">
			<Icon name="alert" />
			<span>{t('{n} items could not be saved to the server.', { n: data.failedOps.length })} <a href="/app/settings?tab=app"><b>{t('Review')}</b></a></span>
		</div>
	{/if}

	<div class="stats">
		<div class="stat"><div><div class="label">{t("Today's sales")}</div><div class="value">{formatNpr(s.salesPaisa, lang)}</div></div><span class="stat-icon"><Icon name="wallet" /></span></div>
		<div class="stat"><div><div class="label">{t('Bills today')}</div><div class="value">{n(s.invoiceCount)}</div></div><span class="stat-icon"><Icon name="receipt" /></span></div>
		<div class="stat"><div><div class="label">{t('Given on credit today')}</div><div class="value">{formatNpr(s.creditGivenPaisa, lang)}</div></div><span class="stat-icon"><Icon name="book" /></span></div>
		<a class="stat" href="/app/customers?filter=owes" style="text-decoration: none; color: inherit"><div><div class="label">{t('Udhaar to collect')}</div><div class="value danger">{formatNpr(owed, lang)}</div></div><span class="stat-icon"><Icon name="users" /></span></a>
	</div>

	{#if Object.keys(s.receivedByMethod).length}
		<div class="card">
			<h3>{t('Received today')}</h3>
			<div class="row-wrap">
				{#each Object.entries(s.receivedByMethod) as [method, amount]}
					<span class="badge info" style="font-size: .85rem; padding: 4px 12px">{method} · {formatNpr(amount, lang)}</span>
				{/each}
			</div>
		</div>
	{/if}

	{#if lowItems.length}
		<div class="card flat">
			<div class="card-head"><h3 class="row"><Icon name="alert" />{t('Running low')}</h3></div>
			<ul class="list">
				{#each lowItems.slice(0, 5) as i (i.id)}
					<li><span class="grow">{i.name}</span><span class="danger bold">{n(data.stockOf(i) ?? 0)} {i.unit}</span></li>
				{/each}
			</ul>
		</div>
	{/if}

	<div class="card flat">
		<div class="card-head"><h3>{t('Recent bills')}</h3><a href="/app/invoices">{t('See all')}</a></div>
		<div class="table-wrap">
			<table class="table">
				<thead><tr><th>{t('Bill')}</th><th class="hide-sm">{t('Customer')}</th><th class="hide-sm">{t('Date')}</th><th></th><th class="num right">{t('Amount')}</th></tr></thead>
				<tbody>
					{#each recent as inv (inv.id)}
						<tr class="click">
							<td><a class="cover bold" href="/app/invoices/{inv.id}">{inv.number}</a><div class="sub muted small show-sm">{inv.customer?.name ?? t('Walk-in')} · {formatDateTime(inv.issuedAt, lang)}</div></td>
							<td class="hide-sm">{inv.customer?.name ?? t('Walk-in')}</td>
							<td class="hide-sm muted">{formatDateTime(inv.issuedAt, lang)}</td>
							<td>{#if inv.pending}<span class="badge warn">{t('Pending')}</span>{/if}{#if inv.status === 'VOID'}<span class="badge err">{t('Void')}</span>{/if}</td>
							<td class="num">{formatNpr(inv.totalPaisa, lang)}</td>
						</tr>
					{:else}
						<tr><td colspan="5" class="muted">{t('No bills yet. Make your first sale!')}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
