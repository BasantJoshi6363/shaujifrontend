<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '$lib/components/Icon.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import SyncBadge from '$lib/components/SyncBadge.svelte';
	import Toasts from '$lib/components/Toasts.svelte';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { logout } from '$lib/logout';
	import { qrs } from '$lib/qr.svelte';
	import { daysUntil } from '$lib/time';

	let { children } = $props();
	let openedFor = '';

	onMount(async () => {
		i18n.init();
		await auth.init();
	});

	// Route guard + data loading
	$effect(() => {
		if (!auth.ready) return;
		const here = page.url.pathname;
		if (!auth.user) {
			data.close();
			openedFor = '';
			void goto(`/login?next=${encodeURIComponent(here + page.url.search)}`, { replaceState: true });
			return;
		}
		if (!auth.storeId) {
			if (here !== '/app/setup') void goto('/app/setup', { replaceState: true });
			return;
		}
		if (openedFor !== auth.storeId) {
			openedFor = auth.storeId;
			void data.open(auth.storeId).then(() => qrs.load());
		}
	});

	const wizard = $derived(page.url.pathname === '/app/setup');
	const ready = $derived(auth.ready && !!auth.user && (wizard || (!!auth.storeId && data.loaded)));
	const path = $derived(page.url.pathname.replace(/\/$/, ''));
	const isActive = (href: string) => (href === '/app' ? path === '/app' : path.startsWith(href));

	// Phones: bottom bar. Desktop: navy sidebar.
	const nav = $derived([
		{ href: '/app', icon: 'home', label: t('Home') },
		{ href: '/app/customers', icon: 'users', label: t('Customers') },
		{ href: '/app/sale', icon: 'cart', label: t('New sale'), sell: true },
		{ href: '/app/items', icon: 'box', label: t('Items') },
		{ href: '/app/more', icon: 'menu', label: t('More') }
	]);
	const sideNav = $derived([
		{ href: '/app', icon: 'home', label: t('Home') },
		{ href: '/app/customers', icon: 'users', label: t('Customers') },
		{ href: '/app/invoices', icon: 'bills', label: t('Bills') },
		...(auth.isManager ? [{ href: '/app/reports', icon: 'chart', label: t('Reports') }] : []),
		{ href: '/app/items', icon: 'box', label: t('Items') },
		{ href: '/app/settings', icon: 'gear', label: t('Settings') }
	]);

	const banner = $derived.by(() => {
		const a = data.access;
		if (!a) return null;
		if (a.state === 'EXPIRED') return { kind: 'err', text: t('Your plan has expired. You can view your records, but cannot create new ones.') };
		if (a.state === 'GRACE') return { kind: 'warn', text: t('Your plan has ended. Renew soon to keep creating bills.') };
		if (a.endsAt) {
			const d = daysUntil(a.endsAt);
			if (d <= 7) return { kind: 'info', text: t('Your plan ends in {n} days.', { n: Math.max(d, 0) }) };
		}
		return null;
	});
</script>

<Seo title="shaujidotcom" description="shaujidotcom" noindex />

{#if !ready}
	<div class="center" style="padding: 80px 20px"><div class="logo" style="font-size: 1.6rem">shauji<b>.com</b></div><p class="muted">{t('Loading…')}</p></div>
{:else if wizard}
	<div class="main" style="padding-bottom: 40px">{@render children()}</div>
{:else}
	<div class="shell">
		<aside class="sidebar noprint">
			<a class="brand" href="/app"><span class="logo">shauji<b>.com</b></span></a>
			<nav class="side-nav" aria-label="Main">
				{#each sideNav as n}
					<a href={n.href} class:active={isActive(n.href)} aria-current={isActive(n.href) ? 'page' : undefined}><Icon name={n.icon} size={20} />{n.label}</a>
				{/each}
			</nav>
			<button class="side-logout" onclick={logout}><Icon name="logout" size={20} />{t('Log out')}</button>
		</aside>
		<div class="content">
			<header class="topbar noprint">
				<span class="title">{data.store?.name ?? auth.store?.name ?? 'shaujidotcom'}</span>
				<SyncBadge />
				<a class="me" href="/app/settings" aria-label={t('Settings')}>{(auth.user?.name ?? '?').slice(0, 1).toUpperCase()}</a>
			</header>
			{#if !data.online}
				<div class="banner warn noprint">{t('You are offline. Your work is saved on this device and will sync when the internet returns.')}</div>
			{/if}
			{#if banner}
				<div class="banner {banner.kind} noprint">{banner.text} <a href="/app/settings?tab=plan"><b>{t('Plans')}</b></a></div>
			{/if}
			<main class="main">{@render children()}</main>
		</div>
		<nav class="bottomnav noprint" aria-label="Main">
			{#each nav as n}
				<a href={n.href} class:active={isActive(n.href)} class:sell={n.sell} aria-current={isActive(n.href) ? 'page' : undefined}>
					{#if n.sell}
						<span class="pill"><Icon name={n.icon} size={22} /><span style="font-size: .7rem; font-weight: 600">{n.label}</span></span>
					{:else}
						<Icon name={n.icon} size={22} />{n.label}
					{/if}
				</a>
			{/each}
		</nav>
	</div>
{/if}
<Toasts />
