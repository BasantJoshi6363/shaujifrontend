<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { page } from '$app/state';
	import AppTab from '$lib/components/settings/AppTab.svelte';
	import PlanTab from '$lib/components/settings/PlanTab.svelte';
	import QrTab from '$lib/components/settings/QrTab.svelte';
	import StoreTab from '$lib/components/settings/StoreTab.svelte';
	import TeamTab from '$lib/components/settings/TeamTab.svelte';
	import { t } from '$lib/i18n.svelte';
	import { logout } from '$lib/logout';

	const tabs = $derived([
		{ id: 'store', icon: 'store', label: t('Shop') },
		{ id: 'qr', icon: 'qr', label: t('Payment QR') },
		{ id: 'team', icon: 'team', label: t('Team') },
		{ id: 'plan', icon: 'card', label: t('Plan') },
		{ id: 'app', icon: 'globe', label: t('App') }
	]);
	let tab = $state(page.url.searchParams.get('tab') ?? 'store');
</script>

<div class="stack-lg">
	<div class="page-head"><h1>{t('Settings')}</h1></div>
	<div class="settings">
		<div class="side-tabs">
			{#each tabs as x}<button class="side-tab" class:active={tab === x.id} onclick={() => (tab = x.id)}><Icon name={x.icon} size={18} />{x.label}</button>{/each}
			<hr />
			<a class="side-tab extra" href="/app/support"><Icon name="help" size={18} />{t('Help and support')}</a>
			<button class="side-tab extra coral" onclick={logout}><Icon name="logout" size={18} />{t('Log out')}</button>
		</div>
		<div>
			{#if tab === 'store'}<StoreTab />{:else if tab === 'qr'}<QrTab />{:else if tab === 'team'}<TeamTab />{:else if tab === 'plan'}<PlanTab />{:else}<AppTab />{/if}
		</div>
	</div>
</div>
