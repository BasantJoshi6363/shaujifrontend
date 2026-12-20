<script lang="ts">
	import { onMount } from 'svelte';
	import Seo from '$lib/components/Seo.svelte';
	import Toasts from '$lib/components/Toasts.svelte';
	import { i18n, t } from '$lib/i18n.svelte';

	let { children } = $props();
	onMount(() => i18n.init());
</script>

<Seo title="shaujidotcom" description="shaujidotcom" noindex />
<div class="auth-box">
	<a class="logo" href="/" style="text-decoration: none; display: block; margin-bottom: 18px; font-size: 1.6rem">shauji<b>.com</b></a>
	<div class="auth-card">{@render children()}</div>
	<p class="center small muted" style="margin-top: 24px">
		<button class="btn btn-ghost btn-sm" onclick={() => i18n.set(i18n.lang === 'ne' ? 'en' : 'ne')}>{i18n.lang === 'ne' ? 'English' : 'नेपाली'}</button>
	</p>
</div>
<Toasts />
