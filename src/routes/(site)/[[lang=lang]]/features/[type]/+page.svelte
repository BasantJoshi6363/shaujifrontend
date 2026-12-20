<script lang="ts">
	import { page } from '$app/state';
	import Icon from '$lib/components/Icon.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { BRAND, SITE_URL } from '$lib/config';
	import { content } from '$lib/site/content';
	import { prefix } from '$lib/site/pages';

	let { data } = $props();

	const lang = $derived(page.params.lang === 'ne' ? 'ne' : 'en');
	const c = $derived(content[lang]);
	const p = $derived(c.types[data.type]);
	const base = $derived(prefix(lang));
	const jsonLd = $derived([
		{
			'@context': 'https://schema.org', '@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: BRAND, item: SITE_URL + (base || '/') },
				{ '@type': 'ListItem', position: 2, name: p.name, item: `${SITE_URL}${base}/features/${data.type}` }
			]
		},
		{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: p.faq.q, acceptedAnswer: { '@type': 'Answer', text: p.faq.a } }] }
	]);
</script>

<Seo title="{p.h1} | {BRAND}" description={p.intro} path="/features/{data.type}" {lang} {jsonLd} />

<section class="hero">
	<div class="wrap">
		<h1>{p.h1}</h1>
		<p class="lead">{p.intro}</p>
		<a class="btn btn-primary btn-lg" href="/register" rel="nofollow">{c.home.cta}<Icon name="next" size={20} /></a>
	</div>
</section>

<section class="section">
	<div class="wrap" style="max-width: 760px">
		<ul class="ticks" style="font-size: 1.1rem">
			{#each p.bullets as b}<li>{b}</li>{/each}
		</ul>
		<details class="faq" open><summary>{p.faq.q}<Icon name="down" size={20} /></summary><p style="margin: 0">{p.faq.a}</p></details>
		<p style="margin-top: 20px"><a class="row" href="{base}/pricing">{c.nav.pricing}<Icon name="next" size={18} /></a></p>
	</div>
</section>
