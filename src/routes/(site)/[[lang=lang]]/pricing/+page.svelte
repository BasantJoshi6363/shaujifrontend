<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Icon from '$lib/components/Icon.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { API_URL, BRAND, SITE_URL } from '$lib/config';
	import { content } from '$lib/site/content';
	import { prefix } from '$lib/site/pages';
	import { formatNpr } from '$lib/money';

	const lang = $derived(page.params.lang === 'ne' ? 'ne' : 'en');
	const c = $derived(content[lang].pricing);
	const base = $derived(prefix(lang));
	let lifetime = $state<number | null>(null);

	// Prices are written into the page for search engines. Only the launch-offer plan is checked live.
	onMount(async () => {
		try {
			const r = await fetch(`${API_URL}/plans`);
			const j = (await r.json()) as { plans: { code: string; pricePaisa: number }[] };
			lifetime = j.plans.find((p) => p.code === 'LIFETIME')?.pricePaisa ?? null;
		} catch {
			/* offline or API down: simply do not show the offer */
		}
	});

	const jsonLd = $derived([
		{
			'@context': 'https://schema.org', '@type': 'Product', name: `${BRAND} ${lang === 'ne' ? 'सदस्यता' : 'subscription'}`, description: c.description,
			offers: [
				{ '@type': 'Offer', name: c.months6, price: '649', priceCurrency: 'NPR', url: `${SITE_URL}${base}/pricing` },
				{ '@type': 'Offer', name: c.months12, price: '1050', priceCurrency: 'NPR', url: `${SITE_URL}${base}/pricing` }
			]
		},
		{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
	]);
</script>

<Seo title={c.title} description={c.description} path="/pricing" {lang} {jsonLd} />

<section class="hero" style="text-align: center">
	<div class="wrap">
		<h1 style="margin-inline: auto">{c.h1}</h1>
		<p class="lead" style="margin-inline: auto">{c.lead}</p>
	</div>
</section>

<section class="section">
	<div class="wrap">
		<div class="cards" style="align-items: start">
			<article class="card plan">
				<h3>{c.trial}</h3>
				<div class="price">{formatNpr(0, lang)}</div>
				<p class="muted">{c.per}</p>
				<ul class="ticks">{#each c.include as i}<li>{i}</li>{/each}</ul>
				<a class="btn btn-block" href="/register" rel="nofollow">{c.choose}</a>
			</article>
			<article class="card plan">
				<h3>{c.months6}</h3>
				<div class="price">{formatNpr(64900, lang)}</div>
				<p class="muted">{c.per}</p>
				<ul class="ticks">{#each c.include as i}<li>{i}</li>{/each}</ul>
				<a class="btn btn-block" href="/register" rel="nofollow">{c.choose}</a>
			</article>
			<article class="card plan best">
				<span class="tag">{c.best}</span>
				<h3>{c.months12}</h3>
				<div class="price">{formatNpr(105000, lang)}</div>
				<p class="muted">{c.per}</p>
				<ul class="ticks">{#each c.include as i}<li>{i}</li>{/each}</ul>
				<a class="btn btn-primary btn-block" href="/register" rel="nofollow">{c.choose}</a>
			</article>
			{#if lifetime !== null}
				<article class="card plan">
					<span class="tag">{c.lifetimeNote}</span>
					<h3>{c.lifetime}</h3>
					<div class="price">{formatNpr(lifetime, lang)}</div>
					<p class="muted">{c.per}</p>
					<ul class="ticks">{#each c.include as i}<li>{i}</li>{/each}</ul>
					<a class="btn btn-accent btn-block" href="/register" rel="nofollow">{c.choose}</a>
				</article>
			{/if}
		</div>
	</div>
</section>

<section class="section alt">
	<div class="wrap" style="max-width: 760px">
		<h2 class="section-title">{c.faqTitle}</h2>
		{#each c.faq as f}
			<details class="faq"><summary>{f.q}<Icon name="down" size={20} /></summary><p style="margin: 0">{f.a}</p></details>
		{/each}
	</div>
</section>
