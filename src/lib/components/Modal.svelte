<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { t } from '$lib/i18n.svelte';

	let { open, title, onclose, full = false, children }: { open: boolean; title: string; onclose: () => void; full?: boolean; children: Snippet } = $props();
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && onclose()} />

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="backdrop noprint" onclick={(e) => e.target === e.currentTarget && onclose()}>
		<div class="sheet" class:full role="dialog" aria-modal="true" aria-label={title}>
			<div class="row between" style="margin-bottom: 12px">
				<h2 style="margin: 0">{title}</h2>
				<button class="btn btn-ghost btn-icon" onclick={onclose} aria-label={t('Close')}><Icon name="x" size={20} /></button>
			</div>
			{@render children()}
		</div>
	</div>
{/if}
