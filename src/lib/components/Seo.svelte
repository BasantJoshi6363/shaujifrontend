<script lang="ts">
	import { BRAND, SITE_URL } from '$lib/config';
	import { LANGS, prefix } from '$lib/site/pages';

	let {
		title,
		description,
		path = '',
		lang = 'en',
		jsonLd = [],
		noindex = false
	}: {
		title: string;
		description: string;
		/** path without the language prefix, e.g. "/pricing" */
		path?: string;
		lang?: 'en' | 'ne';
		jsonLd?: Record<string, unknown>[];
		noindex?: boolean;
	} = $props();

	const url = (l: 'en' | 'ne') => `${SITE_URL}${prefix(l)}${path}` || SITE_URL;
	// "<" is escaped so structured data can never close the script tag early.
	const ld = $derived(jsonLd.map((o) => JSON.stringify(o).replace(/</g, '\\u003c')));
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if noindex}
		<meta name="robots" content="noindex, nofollow" />
	{:else}
		<link rel="canonical" href={url(lang)} />
		{#each LANGS as l}
			<link rel="alternate" hreflang={l} href={url(l)} />
		{/each}
		<link rel="alternate" hreflang="x-default" href={url('en')} />
		<meta property="og:title" content={title} />
		<meta property="og:description" content={description} />
		<meta property="og:type" content="website" />
		<meta property="og:url" content={url(lang)} />
		<meta property="og:site_name" content={BRAND} />
		<meta property="og:locale" content={lang === 'ne' ? 'ne_NP' : 'en_NP'} />
		<meta name="twitter:card" content="summary" />
		<meta name="twitter:title" content={title} />
		<meta name="twitter:description" content={description} />
	{/if}
	{#each ld as json}
		{@html `<script type="application/ld+json">${json}</script>`}
	{/each}
</svelte:head>
