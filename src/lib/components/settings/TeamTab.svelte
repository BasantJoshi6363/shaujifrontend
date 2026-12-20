<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { onMount } from 'svelte';
	import { api, errorMessage } from '$lib/api';
	import { auth } from '$lib/auth.svelte';
	import { t } from '$lib/i18n.svelte';
	import { toast } from '$lib/toast.svelte';

	interface Member { id: string; role: string; user: { id: string; name: string; email: string } }
	interface Invite { id: string; email: string; role: string; expiresAt: string }

	let members = $state<Member[]>([]);
	let invites = $state<Invite[]>([]);
	let email = $state('');
	let role = $state('CASHIER');
	let busy = $state(false);
	let error = $state('');

	async function load() {
		if (!auth.isManager) return;
		try {
			const r = await api.get<{ members: Member[]; invites: Invite[] }>(`/stores/${auth.storeId}/staff`);
			members = r.members;
			invites = r.invites;
		} catch (e) {
			error = errorMessage(e);
		}
	}
	onMount(load);

	async function invite() {
		busy = true;
		try {
			await api.post(`/stores/${auth.storeId}/staff/invites`, { email: email.trim().toLowerCase(), role });
			email = '';
			toast.ok(t('Invitation sent'));
			await load();
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
	async function changeRole(m: Member, r: string) {
		try {
			await api.patch(`/stores/${auth.storeId}/staff/${m.id}`, { role: r });
			await load();
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}
	async function remove(m: Member) {
		if (!confirm(t('Remove {name} from your team?', { name: m.user.name }))) return;
		try {
			await api.del(`/stores/${auth.storeId}/staff/${m.id}`);
			await load();
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}
	async function revoke(i: Invite) {
		try {
			await api.del(`/stores/${auth.storeId}/staff/invites/${i.id}`);
			await load();
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}
</script>

{#if !auth.isManager}
	<p class="muted">{t('Only the owner or a manager can see the team.')}</p>
{:else}
	<div class="stack">
		{#if error}<div class="alert error">{error}</div>{/if}
		<div class="card flat">
			<ul class="list">
				{#each members as m (m.id)}
					<li>
						<span class="avatar">{m.user.name.slice(0, 1).toUpperCase()}</span>
						<span class="grow"><b>{m.user.name}</b><br /><span class="muted small">{m.user.email}</span></span>
						{#if m.role === 'OWNER'}<span class="badge info">{t('Owner')}</span>
						{:else if auth.isOwner}
							<select class="input" style="width: auto; min-height: 36px" value={m.role} onchange={(e) => changeRole(m, e.currentTarget.value)}><option value="MANAGER">{t('Manager')}</option><option value="CASHIER">{t('Cashier')}</option><option value="STAFF">{t('Staff')}</option></select>
							<button class="btn btn-sm danger" onclick={() => remove(m)} aria-label={t('Delete')}><Icon name="x" size={16} /></button>
						{:else}<span class="badge">{m.role}</span>{/if}
					</li>
				{/each}
			</ul>
		</div>
		{#if invites.length}
			<div class="card flat"><div class="card-head"><h3>{t('Waiting to join')}</h3></div>
				<ul class="list">{#each invites as i (i.id)}<li><span class="grow">{i.email} <span class="badge">{i.role}</span></span>{#if auth.isOwner}<button class="btn btn-sm" onclick={() => revoke(i)}>{t('Cancel')}</button>{/if}</li>{/each}</ul>
			</div>
		{/if}
		{#if auth.isOwner}
			<div class="card stack">
				<h3>{t('Invite a team member')}</h3>
				<label class="field"><span>{t('Email')}</span><input class="input" type="email" bind:value={email} /></label>
				<label class="field"><span>{t('Role')}</span>
					<select class="input" bind:value={role}><option value="CASHIER">{t('Cashier: sells and adds customers')}</option><option value="MANAGER">{t('Manager: also items, reports and settings')}</option><option value="STAFF">{t('Staff: basic access')}</option></select>
				</label>
				<button class="btn btn-primary" disabled={busy || !email.trim()} onclick={invite}>{t('Send invitation')}</button>
			</div>
		{/if}
	</div>
{/if}
