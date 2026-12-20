<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { goto } from '$app/navigation';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatDateTime } from '$lib/time';
	import { toast } from '$lib/toast.svelte';

	const lang = $derived(i18n.lang);

	async function clearLocal() {
		if (data.pendingCount > 0 && !confirm(t('{n} items are not synced yet and will be lost. Continue?', { n: data.pendingCount }))) return;
		if (!confirm(t('Remove all data stored on this device? It will download again from the server when you are online.'))) return;
		await data.clearLocalData();
		toast.ok(t('Local data removed'));
		await goto('/app', { invalidateAll: true });
		location.reload();
	}
</script>

<div class="stack">
	<div class="card stack">
		<h3>{t('Language')}</h3>
		<div class="tabs"><button class="chip" class:active={lang === 'en'} onclick={() => i18n.set('en')}>English</button><button class="chip" class:active={lang === 'ne'} onclick={() => i18n.set('ne')}>नेपाली</button></div>
	</div>

	<div class="card stack">
		<h3>{t('Sync')}</h3>
		<div class="row between"><span class="muted">{t('Status')}</span><b>{data.online ? (data.syncing ? t('Syncing…') : t('Online')) : t('Offline')}</b></div>
		<div class="row between"><span class="muted">{t('Waiting to sync')}</span><b>{data.pendingCount}</b></div>
		<div class="row between"><span class="muted">{t('Last synced')}</span><b>{data.lastSyncAt ? formatDateTime(data.lastSyncAt, lang) : '-'}</b></div>
		{#if data.syncError}<div class="alert error">{data.syncError}</div>{/if}
		<button class="btn" disabled={!data.online || data.syncing} onclick={() => data.syncNow()}><Icon name="refresh" size={18} />{t('Sync now')}</button>
	</div>

	{#if data.failedOps.length}
		<div class="card flat">
			<div class="card-head"><h3 class="danger">{t('Could not be saved')}</h3></div>
			<ul class="list">
				{#each data.failedOps as op (op.opId)}
					<li style="flex-wrap: wrap">
						<span class="grow"><b>{op.type}</b><br /><span class="danger small">{op.error}</span><br /><span class="muted small">{formatDateTime(op.clientCreatedAt, lang)}</span></span>
						<button class="btn btn-sm" onclick={() => data.retryFailed(op)}>{t('Retry')}</button>
						<button class="btn btn-sm danger" onclick={() => data.discardFailed(op)}>{t('Discard')}</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<div class="card stack">
		<h3>{t('This device')}</h3>
		<p class="muted small" style="margin: 0">{t('Your shop data is stored on this device so the app works offline. On a shared computer, log out and remove local data when you finish.')}</p>
		<button class="btn danger" onclick={clearLocal}>{t('Remove data from this device')}</button>
	</div>
</div>
