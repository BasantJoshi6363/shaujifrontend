<script lang="ts">
	import { page } from '$app/state';
	import Icon from '$lib/components/Icon.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { BRAND, SITE_URL } from '$lib/config';
	import { content } from '$lib/site/content';
	import { FEATURE_SLUGS, prefix } from '$lib/site/pages';

	const lang = $derived(page.params.lang === 'ne' ? 'ne' : 'en');
	const c = $derived(content[lang].home);
	const base = $derived(prefix(lang));
	const featureIcons = ['receipt', 'book', 'offline', 'qr', 'stock', 'chart', 'team', 'flag'];
	const jsonLd = $derived([
		{ '@context': 'https://schema.org', '@type': 'Organization', name: BRAND, url: SITE_URL, logo: `${SITE_URL}/icon-512.png` },
		{
			'@context': 'https://schema.org', '@type': 'SoftwareApplication', name: BRAND, applicationCategory: 'BusinessApplication',
			operatingSystem: 'Web, Android, iOS', description: c.description, inLanguage: lang,
			offers: [
				{ '@type': 'Offer', name: '6 months', price: '649', priceCurrency: 'NPR' },
				{ '@type': 'Offer', name: '12 months', price: '1050', priceCurrency: 'NPR' }
			]
		},
		{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
	]);
</script>

<Seo title={c.title} description={c.description} path="" {lang} {jsonLd} />

<section class="hero">
	<div class="wrap row-wrap" style="gap: 40px; align-items: center; justify-content: space-between">
		<div style="flex: 1 1 420px">
			<h1>{c.h1}</h1>
			<p class="lead">{c.lead}</p>
			<div class="row-wrap">
				<a class="btn btn-primary btn-lg" href="/register" rel="nofollow">{c.cta}<Icon name="next" size={20} /></a>
				<a class="btn btn-lg" href="{base}/pricing">{c.cta2}</a>
			</div>
			<p class="muted small" style="margin-top: 14px">{c.note}</p>
		</div>
		<div class="screenshot" aria-hidden="true" style="flex: 0 1 340px">
			<div class="row between"><b>{c.mock.title}</b><span class="badge ok"><Icon name="check" size={12} /></span></div>
			<ul class="list">
				<li style="padding-inline: 0"><span class="grow">{c.mock.item1}</span><b>Rs 375</b></li>
				<li style="padding-inline: 0"><span class="grow">{c.mock.item2}</span><b>Rs 120</b></li>
				<li style="padding-inline: 0"><span class="grow bold">{c.mock.total}</span><b style="font-size: 1.3rem">Rs 495</b></li>
			</ul>
			<div class="grid-2" style="grid-template-columns: repeat(3, 1fr)">
				<span class="btn btn-primary">{c.mock.cash}</span><span class="btn">{c.mock.qr}</span><span class="btn">{c.mock.credit}</span>
			</div>
		</div>
	</div>
</section>

<section class="section">
	<div class="wrap">
		<h2 class="section-title">{c.featuresTitle}</h2>
		<div class="cards">
			{#each c.features as f, i}
				<article class="card feature"><span class="ico"><Icon name={featureIcons[i] ?? 'check'} size={22} /></span><h3>{f.t}</h3><p class="muted small" style="margin: 0">{f.d}</p></article>
			{/each}
		</div>
	</div>
</section>

<section class="section band">
	<div class="wrap">
		<h2 class="section-title">{c.stepsTitle}</h2>
		<ol class="cards" style="list-style: none; padding: 0; margin: 0">
			{#each c.steps as s, i}
				<li class="step"><span class="num">{i + 1}</span><h3>{s.t}</h3><p class="muted" style="margin: 0">{s.d}</p></li>
			{/each}
		</ol>
	</div>
</section>

<section class="section">
	<div class="wrap">
		<h2 class="section-title">{c.forTitle}</h2>
		<div class="cards">
			{#each FEATURE_SLUGS as slug}
				<a class="card" href="{base}/features/{slug}" style="text-decoration: none; color: inherit">
					<h3>{content[lang].types[slug].name}</h3>
					<p class="muted small" style="margin: 0">{content[lang].types[slug].intro}</p>
				</a>
			{/each}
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

<section class="section">
	<div class="wrap" style="max-width: 860px">
		<div class="cta-box">
			<h2>{c.finalTitle}</h2>
			<p>{c.finalText}</p>
			<a class="btn btn-light btn-lg" href="/register" rel="nofollow">{c.cta}</a>
		</div>
	</div>
</section>
