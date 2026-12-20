<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { data } from '$lib/data.svelte';
	import { formatNpr } from '$lib/money';
	import { i18n, t } from '$lib/i18n.svelte';
	import { toast } from '$lib/toast.svelte';
	import type { Customer } from '$lib/types';

	let { onpick }: { onpick: (c: Customer) => void } = $props();

	let q = $state('');
	let adding = $state(false);
	let name = $state('');
	let phone = $state('');
	let busy = $state(false);

	const matches = $derived.by(() => {
		const s = q.trim().toLowerCase();
		const list = data.customers.filter((c) => c.isActive);
		const found = s ? list.filter((c) => c.name.toLowerCase().includes(s) || (c.phone ?? '').includes(s)) : list;
		return found.slice(0, 30).sort((a, b) => a.name.localeCompare(b.name));
	});

	async function addCustomer() {
		if (name.trim().length < 1) return toast.error(t('Enter the customer name'));
		busy = true;
		try {
			const c = await data.createCustomer({ name: name.trim(), phone: phone.trim() ? phone.trim() : undefined });
			onpick(c);
		} finally {
			busy = false;
		}
	}
</script>

{#if adding}
	<div class="stack">
		<label class="field"><span>{t('Name')}</span><input class="input" bind:value={name} /></label>
		<label class="field"><span>{t('Phone (optional)')}</span><input class="input" inputmode="tel" bind:value={phone} /></label>
		<div class="grid-2">
			<button class="btn" onclick={() => (adding = false)}>{t('Back')}</button>
			<button class="btn btn-primary" disabled={busy} onclick={addCustomer}>{t('Save customer')}</button>
		</div>
	</div>
{:else}
	<div class="stack">
		<div class="search"><Icon name="search" size={18} /><input class="input" placeholder={t('Search name or phone')} bind:value={q} /></div>
		<button class="btn btn-block" onclick={() => (adding = true)}><Icon name="plus" size={18} />{t('New customer')}</button>
		<ul class="list card flat" style="max-height: 46dvh; overflow-y: auto">
			{#each matches as c (c.id)}
				<li>
					<button class="list-row" style="padding: 0; border: 0" onclick={() => onpick(c)}>
						<span class="avatar">{c.name.slice(0, 1).toUpperCase()}</span>
						<span class="grow"><b>{c.name}</b><br /><span class="muted small">{c.phone ?? ''}</span></span>
						{#if data.balanceOf(c) > 0}<span class="danger small bold">{formatNpr(data.balanceOf(c), i18n.lang)}</span>{/if}
					</button>
				</li>
			{:else}
				<li class="muted">{t('No customers found')}</li>
			{/each}
		</ul>
	</div>
{/if}
