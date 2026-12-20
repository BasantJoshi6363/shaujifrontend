<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { page } from '$app/state';
	import Modal from '$lib/components/Modal.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatNpr } from '$lib/money';
	import { toast } from '$lib/toast.svelte';

	const lang = $derived(i18n.lang);
	let q = $state('');
	let filter = $state<'all' | 'owes'>(page.url.searchParams.get('filter') === 'owes' ? 'owes' : 'all');
	let adding = $state(false);
	let name = $state('');
	let phone = $state('');
	let address = $state('');

	const rows = $derived.by(() => {
		const s = q.trim().toLowerCase();
		let list = data.customers.filter((c) => c.isActive).map((c) => ({ c, bal: data.balanceOf(c) }));
		if (s) list = list.filter(({ c }) => c.name.toLowerCase().includes(s) || (c.phone ?? '').includes(s));
		if (filter === 'owes') return list.filter((r) => r.bal > 0).sort((a, b) => b.bal - a.bal);
		return list.sort((a, b) => a.c.name.localeCompare(b.c.name));
	});
	const totalOwed = $derived(data.customers.reduce((s, c) => s + Math.max(0, data.balanceOf(c)), 0));

	async function save() {
		if (!name.trim()) return toast.error(t('Enter the customer name'));
		const ph = phone.replace(/[\s-]/g, '');
		if (ph && !/^\+?\d{7,15}$/.test(ph)) return toast.error(t('Enter a valid phone number'));
		await data.createCustomer({ name: name.trim(), phone: ph || undefined, address: address.trim() || undefined });
		name = phone = address = '';
		adding = false;
		toast.ok(t('Customer added'));
	}
</script>

<div class="stack-lg">
	<div class="page-head">
		<h1>{t('Customers')}</h1>
		<div class="actions"><button class="btn btn-primary" onclick={() => (adding = true)} disabled={!data.canWrite}><Icon name="plus" />{t('Add')}</button></div>
	</div>
	<div class="stats">
		<div class="stat"><div><div class="label">{t('Udhaar to collect')}</div><div class="value danger">{formatNpr(totalOwed, lang)}</div></div><span class="stat-icon"><Icon name="book" /></span></div>
	</div>
	<div class="card flat">
		<div class="toolbar">
			<div class="search"><Icon name="search" size={18} /><input class="input" type="search" placeholder={t('Search name or phone')} bind:value={q} /></div>
			<div class="tabs">
				<button class="chip" class:active={filter === 'all'} onclick={() => (filter = 'all')}>{t('All')}</button>
				<button class="chip" class:active={filter === 'owes'} onclick={() => (filter = 'owes')}>{t('Owes money')}</button>
			</div>
		</div>
		<div class="table-wrap">
			<table class="table">
				<thead><tr><th>{t('Customer')}</th><th class="hide-sm">{t('Status')}</th><th class="num right">{t('Amount')}</th><th></th></tr></thead>
				<tbody>
					{#each rows as { c, bal } (c.id)}
						<tr class="click">
							<td>
								<a class="cover" href="/app/customers/{c.id}">
									<span class="cell"><span class="avatar">{c.name.slice(0, 1).toUpperCase()}</span><span><b>{c.name}</b><span class="sub" style="display: block">{c.phone ?? ''}</span></span></span>
								</a>
							</td>
							<td class="hide-sm">{#if bal > 0}<span class="badge info">{t('Owes money')}</span>{:else if bal < 0}<span class="badge ok">{t('Advance')}</span>{/if}</td>
							<td class="num" class:danger={bal > 0} class:ok={bal < 0}>{formatNpr(Math.abs(bal), lang)}</td>
							<td class="muted" style="width: 36px"><Icon name="next" /></td>
						</tr>
					{:else}
						<tr><td colspan="4" class="muted">{t('No customers found')}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>

<Modal open={adding} title={t('New customer')} onclose={() => (adding = false)}>
	<div class="stack">
		<label class="field"><span>{t('Name')}</span><input class="input" maxlength="80" bind:value={name} /></label>
		<label class="field"><span>{t('Phone (optional)')}</span><input class="input" inputmode="tel" bind:value={phone} /></label>
		<label class="field"><span>{t('Address (optional)')}</span><input class="input" maxlength="200" bind:value={address} /></label>
		<button class="btn btn-primary" onclick={save}>{t('Save customer')}</button>
	</div>
</Modal>
