<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { onDestroy } from 'svelte';
	import { api, errorMessage } from '$lib/api';
	import Modal from '$lib/components/Modal.svelte';
	import { auth } from '$lib/auth.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatDateTime } from '$lib/time';
	import { toast } from '$lib/toast.svelte';

	interface Thread { id: string; subject: string | null; status: 'OPEN' | 'CLOSED'; updatedAt: string; messages: { body: string }[] }
	interface Msg { id: string; senderType: 'USER' | 'AGENT'; body: string; createdAt: string }

	const lang = $derived(i18n.lang);
	const base = $derived(`/stores/${auth.storeId}/support`);
	let threads = $state<Thread[]>([]);
	let open = $state<Thread | null>(null);
	let msgs = $state<Msg[]>([]);
	let text = $state('');
	let newOpen = $state(false);
	let subject = $state('');
	let first = $state('');
	let busy = $state(false);
	let poll: ReturnType<typeof setInterval> | undefined;

	async function loadThreads() {
		try {
			threads = (await api.get<{ threads: Thread[] }>(`${base}/threads`)).threads;
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}
	$effect(() => {
		if (data.online) void loadThreads();
	});

	async function loadMsgs(reset = false) {
		if (!open) return;
		const after = !reset && msgs.length ? `?after=${encodeURIComponent(msgs[msgs.length - 1]!.createdAt)}` : '';
		try {
			const r = await api.get<{ messages: Msg[] }>(`${base}/threads/${open.id}/messages${after}`);
			msgs = reset ? r.messages : [...msgs, ...r.messages.filter((m) => !msgs.some((x) => x.id === m.id))];
		} catch {
			/* offline: keep what we have */
		}
	}
	async function openThread(th: Thread) {
		open = th;
		msgs = [];
		await loadMsgs(true);
		clearInterval(poll);
		poll = setInterval(() => void loadMsgs(), 8000);
	}
	function closeThread() {
		open = null;
		clearInterval(poll);
		void loadThreads();
	}
	onDestroy(() => clearInterval(poll));

	async function send() {
		if (!text.trim() || !open) return;
		busy = true;
		try {
			await api.post(`${base}/threads/${open.id}/messages`, { body: text.trim() });
			text = '';
			await loadMsgs();
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}

	async function create() {
		if (first.trim().length < 1) return toast.error(t('Write your message'));
		busy = true;
		try {
			const r = await api.post<{ thread: Thread }>(`${base}/threads`, { ...(subject.trim().length >= 3 ? { subject: subject.trim() } : {}), message: first.trim() });
			newOpen = false;
			subject = first = '';
			await loadThreads();
			await openThread(r.thread);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}

	async function whatsapp() {
		try {
			const r = await api.get<{ url: string }>(`${base}/whatsapp${open ? `?threadId=${open.id}` : ''}`);
			window.open(r.url, '_blank', 'noopener');
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}
</script>

<div class="stack-lg">
	<div class="page-head"><h1>{t('Help and support')}</h1><button class="btn btn-sm" style="background: #25d366; color: #fff; border-color: #25d366" disabled={!data.online} onclick={whatsapp}><Icon name="whatsapp" size={16} />WhatsApp</button></div>
	{#if !data.online}<div class="alert">{t('Support chat needs an internet connection.')}</div>{/if}

	{#if open}
		<div class="row"><button class="btn btn-sm" onclick={closeThread}><Icon name="back" size={16} />{t('Back')}</button><b class="grow">{open.subject ?? t('Conversation')}</b>{#if open.status === 'CLOSED'}<span class="badge">{t('Closed')}</span>{/if}</div>
		<div class="card stack" style="min-height: 40dvh; max-height: 56dvh; overflow-y: auto; background: #f3f5f9">
			{#each msgs as m (m.id)}
				<div style="align-self: {m.senderType === 'USER' ? 'flex-end' : 'flex-start'}; max-width: 85%; background: {m.senderType === 'USER' ? 'var(--brand)' : '#fff'}; color: {m.senderType === 'USER' ? '#fff' : 'inherit'}; border: 1px solid var(--border); border-radius: 14px; padding: 8px 12px">
					<div style="white-space: pre-wrap">{m.body}</div>
					<div class="small" style="opacity: .7">{m.senderType === 'AGENT' ? 'shaujidotcom · ' : ''}{formatDateTime(m.createdAt, lang)}</div>
				</div>
			{/each}
		</div>
		{#if open.status === 'OPEN'}
			<div class="row"><input class="input grow" maxlength="2000" placeholder={t('Type a message')} bind:value={text} onkeydown={(e) => e.key === 'Enter' && send()} /><button class="btn btn-primary" disabled={busy || !text.trim()} onclick={send}>{t('Send')}</button></div>
		{/if}
	{:else}
		<button class="btn btn-primary btn-lg" disabled={!data.online} onclick={() => (newOpen = true)}><Icon name="plus" size={18} />{t('Start a conversation')}</button>
		<div class="card flat">
			<ul class="list">
				{#each threads as th (th.id)}
					<li><button class="list-row" style="padding: 0; border: 0" onclick={() => openThread(th)}><span class="grow"><b>{th.subject ?? t('Conversation')}</b> {#if th.status === 'CLOSED'}<span class="badge">{t('Closed')}</span>{/if}<br /><span class="muted small">{th.messages[0]?.body.slice(0, 70) ?? ''}</span></span><span class="muted small">{formatDateTime(th.updatedAt, lang)}</span></button></li>
				{:else}
					<li class="muted">{t('No conversations yet.')}</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<Modal open={newOpen} title={t('Start a conversation')} onclose={() => (newOpen = false)}>
	<div class="stack">
		<label class="field"><span>{t('Subject (optional)')}</span><input class="input" maxlength="120" bind:value={subject} /></label>
		<label class="field"><span>{t('How can we help?')}</span><textarea class="input" rows="4" maxlength="2000" bind:value={first}></textarea></label>
		<button class="btn btn-primary" disabled={busy} onclick={create}>{t('Send')}</button>
	</div>
</Modal>
