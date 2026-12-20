<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { onMount } from 'svelte';
	import { api, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { PAY_INSTRUCTIONS, PAY_QR_URL, SUPPORT_WHATSAPP } from '$lib/config';
	import { i18n, t } from '$lib/i18n.svelte';
	import { formatNpr } from '$lib/money';
	import { formatDate } from '$lib/time';
	import { toast } from '$lib/toast.svelte';

	interface Plan { code: 'M6' | 'M12' | 'LIFETIME'; label: string; pricePaisa: number }
	interface Sub {
		access: { state: string; plan: string | null; endsAt: string | null; daysLeft: number | null; lifetime: boolean };
		payments: { id: string; plan: string; amountPaisa: number; method: string; reference: string; status: string; decisionNote: string | null; createdAt: string }[];
	}

	const lang = $derived(i18n.lang);
	let plans = $state<Plan[]>([]);
	let sub = $state<Sub | null>(null);
	let chosen = $state<Plan['code']>('M12');
	let method = $state('ESEWA');
	let reference = $state('');
	let busy = $state(false);
	let error = $state('');

	async function load() {
		try {
			plans = (await api.publicGet<{ plans: Plan[] }>('/plans')).plans;
			sub = await api.get<Sub>(`/stores/${auth.storeId}/subscription`);
		} catch (e) {
			error = errorMessage(e);
		}
	}
	onMount(load);

	async function submit() {
		if (reference.trim().length < 4) return toast.error(t('Enter the transaction ID from your payment app'));
		busy = true;
		try {
			await api.post(`/stores/${auth.storeId}/subscription/payments`, { plan: chosen, method, reference: reference.trim() });
			reference = '';
			toast.ok(t('Thanks! We will confirm your payment shortly.'));
			await load();
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}

	const stateBadge: Record<string, string> = { ACTIVE: 'ok', GRACE: 'warn', EXPIRED: 'err' };
	const payBadge: Record<string, string> = { PENDING: 'warn', VERIFIED: 'ok', REJECTED: 'err' };
</script>

<div class="stack">
	{#if error}<div class="alert error">{error}</div>{/if}
	{#if sub}
		<div class="card stack">
			<div class="row between"><h3 style="margin: 0">{t('Your plan')}</h3><span class="badge {stateBadge[sub.access.state]}">{sub.access.state}</span></div>
			{#if sub.access.lifetime}<p class="row" style="margin: 0"><Icon name="infinity" /> {t('Lifetime plan. Thank you for supporting us early!')}</p>
			{:else if sub.access.endsAt}<p style="margin: 0">{t('Valid until {date}', { date: formatDate(sub.access.endsAt, lang) })} · {t('{n} days left', { n: sub.access.daysLeft ?? 0 })}</p>{/if}
		</div>
	{/if}

	{#if auth.isOwner}
		<div class="card stack">
			<h3>{t('Choose a plan')}</h3>
			<div class="stack" style="gap: 8px">
				{#each plans as p}
					<label class="card row" style="padding: 14px; cursor: pointer; {chosen === p.code ? 'border: 2px solid var(--navy)' : ''}">
						<input type="radio" name="plan" value={p.code} bind:group={chosen} />
						<span class="grow"><b>{t(p.label)}</b></span><b>{formatNpr(p.pricePaisa, lang)}</b>
					</label>
				{/each}
			</div>
			<div class="alert info">{PAY_INSTRUCTIONS}</div>
			{#if PAY_QR_URL}<img class="qr-img" src={PAY_QR_URL} alt={t('shaujidotcom payment QR')} />{/if}
			<a class="btn btn-sm" href="https://wa.me/{SUPPORT_WHATSAPP}" target="_blank" rel="noopener"><Icon name="whatsapp" size={16} />{t('Ask for payment details on WhatsApp')}</a>
			<div class="grid-2">
				<label class="field"><span>{t('Paid with')}</span>
					<select class="input" bind:value={method}><option value="ESEWA">eSewa</option><option value="FONEPAY">Fonepay</option><option value="KHALTI">Khalti</option><option value="BANK">{t('Bank')}</option><option value="OTHER">{t('Other')}</option></select>
				</label>
				<label class="field"><span>{t('Transaction ID')}</span><input class="input" maxlength="100" bind:value={reference} /></label>
			</div>
			<button class="btn btn-primary" disabled={busy} onclick={submit}>{t('I have paid')}</button>
		</div>
	{:else}
		<p class="muted">{t('Only the owner can renew the plan.')}</p>
	{/if}

	{#if sub?.payments.length}
		<div class="card flat"><div class="card-head"><h3>{t('Payments')}</h3></div>
			<ul class="list">
				{#each sub.payments as p (p.id)}
					<li><span class="grow"><b>{p.plan}</b> · {formatNpr(p.amountPaisa, lang)}<br /><span class="muted small">{p.method} · {p.reference}{#if p.decisionNote} · {p.decisionNote}{/if}</span></span><span class="badge {payBadge[p.status]}">{p.status}</span></li>
				{/each}
			</ul>
		</div>
	{/if}
</div>
