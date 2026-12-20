<script lang="ts">
	import { toast } from '$lib/toast.svelte';
</script>

<div class="toasts noprint" aria-live="polite">
	{#each toast.list as item (item.id)}
		<div class="toast {item.kind}">{item.text}</div>
	{/each}
</div>
