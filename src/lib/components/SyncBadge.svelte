<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { data } from '$lib/data.svelte';
	import { t } from '$lib/i18n.svelte';
</script>

<button class="btn btn-sm sync-btn" onclick={() => data.syncNow()} aria-label={t('Sync now')}>
	{#if !data.online}
		<Icon name="offline" size={16} /><span>{t('Offline')}</span>
	{:else if data.syncing}
		<Icon name="refresh" size={16} /><span>{t('Syncing…')}</span>
	{:else if data.pendingCount > 0}
		<Icon name="cloud" size={16} /><span>{t('{n} waiting', { n: data.pendingCount })}</span>
	{:else}
		<Icon name="ok" size={16} /><span>{t('Synced')}</span>
	{/if}
</button>
