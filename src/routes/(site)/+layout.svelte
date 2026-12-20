<script lang="ts">
	import { page } from '$app/state';
	import Icon from '$lib/components/Icon.svelte';
	import { content } from '$lib/site/content';
	import { FEATURE_SLUGS, prefix } from '$lib/site/pages';
	import { SUPPORT_WHATSAPP } from '$lib/config';

	let { children } = $props();

	const lang = $derived(page.params.lang === 'ne' ? 'ne' : 'en');
	const c = $derived(content[lang]);
	const base = $derived(prefix(lang));
	// Language switch keeps you on the same page
	const other = $derived(lang === 'ne' ? 'en' : 'ne');
	const switchHref = $derived(
		(other === 'ne' ? '/ne' : '') + (page.url.pathname.replace(/^\/ne(?=\/|$)/, '').replace(/\/$/, '') || (other === 'ne' ? '' : '/'))
	);
</script>

<svelte:head>
	<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
</svelte:head>

<header class="site-header">
	<div class="wrap">
		<a class="logo" href={base || '/'} style="text-decoration: none">shauji<b>.com</b></a>
		<nav class="site-nav" aria-label="Main">
			<details>
				<summary>{c.nav.features}<Icon name="down" size={16} /></summary>
				<div>
					{#each FEATURE_SLUGS as slug}
						<a href="{base}/features/{slug}">{c.types[slug].nav}</a>
					{/each}
				</div>
			</details>
			<a href="{base}/pricing">{c.nav.pricing}</a>
		</nav>
		<a href={switchHref} hreflang={other} lang={other}>{c.nav.lang}</a>
		<a class="btn btn-sm btn-ghost" href="/login" rel="nofollow">{c.nav.login}</a>
		<a class="btn btn-sm btn-primary" href="/register" rel="nofollow">{c.nav.start}</a>
	</div>
</header>

<main>{@render children()}</main>

<footer class="site-footer">
	<div class="wrap footer-grid">
		<div>
			<div class="logo" style="color: #fff">shauji<b>.com</b></div>
			<p>{c.footer.tagline}</p>
			<p><a href="https://wa.me/{SUPPORT_WHATSAPP}" rel="noopener">{c.footer.contact}</a></p>
		</div>
		<div>
			<b>{c.footer.product}</b>
			<p><a href="{base}/pricing">{c.nav.pricing}</a><br /><a href="/login" rel="nofollow">{c.nav.login}</a><br /><a href="/register" rel="nofollow">{c.nav.start}</a></p>
		</div>
		<div>
			<b>{c.footer.business}</b>
			<p>
				{#each FEATURE_SLUGS as slug}<a href="{base}/features/{slug}">{c.types[slug].nav}</a><br />{/each}
			</p>
		</div>
	</div>
	<div class="wrap footer-bottom">© {new Date().getFullYear()} shaujidotcom. {c.footer.rights}</div>
</footer>
