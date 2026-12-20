<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatNpr } from '$lib/money';
	import { formatDateTime, isOnNptDay, todayNpt } from '$lib/time';

	const lang = $derived(i18n.lang);
	let date = $state(todayNpt());
	let filter = $state<'all' | 'credit' | 'void'>('all');

	const day = $derived(data.invoices.filter((i) => isOnNptDay(i.issuedAt, date)));
	const list = $derived(
		day.filter((i) => (filter === 'credit' ? i.status === 'ISSUED' && i.duePaisa > 0 : filter === 'void' ? i.status === 'VOID' : true))
	);
	const sales = $derived(day.filter((i) => i.status === 'ISSUED').reduce((s, i) => s + i.totalPaisa, 0));
</script>

<div class="stack-lg">
	<div class="page-head">
		<h1>{t('Bills')}</h1>
		<div class="actions">
			<input class="input" type="date" style="width: auto" bind:value={date} max={todayNpt()} aria-label={t('Date')} />
			<a class="btn btn-primary" href="/app/sale"><Icon name="plus" />{t('New sale')}</a>
		</div>
	</div>
	<div class="stats">
		<div class="stat"><div><div class="label">{t("Day's sales")}</div><div class="value">{formatNpr(sales, lang)}</div></div><span class="stat-icon"><Icon name="wallet" /></span></div>
	</div>
	<div class="card flat">
		<div class="toolbar">
			<div class="tabs">
				{#each [['all', 'All'], ['credit', 'On credit'], ['void', 'Void']] as [k, label]}
					<button class="chip" class:active={filter === k} onclick={() => (filter = k as typeof filter)}>{t(label as string)}</button>
				{/each}
			</div>
		</div>
		<div class="table-wrap">
			<table class="table">
				<thead><tr><th>{t('Bill')}</th><th class="hide-sm">{t('Customer')}</th><th class="hide-sm">{t('Date')}</th><th>{t('Status')}</th><th class="num right">{t('Amount')}</th></tr></thead>
				<tbody>
					{#each list as inv (inv.id)}
						<tr class="click">
							<td><a class="cover bold" href="/app/invoices/{inv.id}">{inv.number}</a><div class="sub muted small show-sm">{inv.customer?.name ?? t('Walk-in')} · {formatDateTime(inv.issuedAt, lang)}</div></td>
							<td class="hide-sm">{inv.customer?.name ?? t('Walk-in')}</td>
							<td class="hide-sm muted">{formatDateTime(inv.issuedAt, lang)}</td>
							<td>
								{#if inv.pending && !inv.failed}<span class="badge warn">{t('Pending')}</span>{/if}
								{#if inv.failed}<span class="badge err">{t('Not saved')}</span>{/if}
								{#if inv.status === 'VOID'}<span class="badge err">{t('Void')}</span>{/if}
								{#if inv.status === 'ISSUED' && inv.duePaisa > 0}<span class="badge warn">{t('Credit')}</span>{/if}
								{#if inv.status === 'ISSUED' && !inv.pending && !inv.failed && inv.duePaisa <= 0}<span class="badge ok">{t('Paid')}</span>{/if}
							</td>
							<td class="num" class:muted={inv.status === 'VOID'} style={inv.status === 'VOID' ? 'text-decoration: line-through' : ''}>{formatNpr(inv.totalPaisa, lang)}</td>
						</tr>
					{:else}
						<tr><td colspan="5" class="muted">{t('No bills for this day.')}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
