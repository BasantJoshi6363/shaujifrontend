<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { auth } from '$lib/auth.svelte';
	import { logout } from '$lib/logout';
	import { i18n, t } from '$lib/i18n.svelte';

</script>

<div class="stack-lg">
	<h1 style="margin: 0">{t('More')}</h1>
	<div class="card flat">
		<a class="list-row" href="/app/invoices"><Icon name="bills" /> <span class="grow">{t('All bills')}</span><Icon name="next" /></a>
		{#if auth.isManager}<a class="list-row" href="/app/reports"><Icon name="chart" /> <span class="grow">{t('Reports')}</span><Icon name="next" /></a>{/if}
		<a class="list-row" href="/app/support"><Icon name="chat" /> <span class="grow">{t('Help and support')}</span><Icon name="next" /></a>
		<a class="list-row" href="/app/settings"><Icon name="gear" /> <span class="grow">{t('Settings')}</span><Icon name="next" /></a>
		<button class="list-row" onclick={() => i18n.set(i18n.lang === 'ne' ? 'en' : 'ne')}><Icon name="globe" /> <span class="grow">{i18n.lang === 'ne' ? 'English' : 'नेपाली'}</span></button>
		<button class="list-row danger" onclick={logout}><Icon name="logout" /> <span class="grow">{t('Log out')}</span></button>
	</div>
	<p class="muted small center">{auth.user?.name} · {auth.user?.email}</p>
</div>
