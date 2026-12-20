<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { goto } from '$app/navigation';
	import CustomerPicker from '$lib/components/CustomerPicker.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { data } from '$lib/data.svelte';
	import { i18n, t } from '$lib/i18n.svelte';
	import { SaleError, computeTotals, formatNpr, formatQty, parseQty, parseRupees } from '$lib/money';
	import { qrs, type QrItem } from '$lib/qr.svelte';
	import { toast } from '$lib/toast.svelte';
	import type { Customer, Invoice, Item, PaymentMethod } from '$lib/types';

	interface CartLine { key: string; itemId: string | null; name: string; unit: string; unitPricePaisa: number; qty: number }

	const lang = $derived(i18n.lang);
	let cart = $state<CartLine[]>([]);
	let q = $state('');
	let discountText = $state('');
	let customer = $state<Customer | null>(null);
	let checkout = $state(false);
	let picking = $state(false);
	let qrOpen = $state(false);
	let creditOpen = $state(false);
	let customOpen = $state(false);
	let paidNowText = $state('');
	let activeQr = $state<QrItem | null>(null);
	let wantCredit = false;
	let busy = $state(false);
	let done = $state<Invoice | null>(null);
	let customName = $state('');
	let customPrice = $state('');
	let customQty = $state('1');

	const tiles = $derived.by(() => {
		const s = q.trim().toLowerCase();
		if (!s) return data.topItems(12);
		return data.items
			.filter((i) => i.isActive && (i.name.toLowerCase().includes(s) || i.barcode === q.trim()))
			.sort((a, b) => a.name.localeCompare(b.name))
			.slice(0, 24);
	});

	const discountPaisa = $derived(discountText.trim() ? (parseRupees(discountText) ?? 0) : 0);
	const discountInvalid = $derived(discountText.trim() !== '' && parseRupees(discountText) === null);
	const totals = $derived.by(() => {
		try {
			return computeTotals(cart, discountPaisa, data.store?.vatEnabled ?? false);
		} catch {
			return null;
		}
	});
	const total = $derived(totals?.totalPaisa ?? 0);

	function add(item: Item) {
		const existing = cart.find((l) => l.itemId === item.id);
		if (existing) existing.qty = Math.round((existing.qty + 1) * 1000) / 1000;
		else cart.push({ key: crypto.randomUUID(), itemId: item.id, name: item.name, unit: item.unit, unitPricePaisa: item.pricePaisa, qty: 1 });
		q = '';
	}

	// Barcode scanners type the code and press Enter
	function onSearchKey(e: KeyboardEvent) {
		if (e.key !== 'Enter') return;
		const code = q.trim();
		const exact = data.items.find((i) => i.isActive && i.barcode === code);
		if (exact) add(exact);
		else if (tiles.length === 1) add(tiles[0]!);
	}

	function setQty(l: CartLine, text: string) {
		const v = parseQty(text);
		if (v === null) return toast.error(t('Enter a quantity like 1 or 0.5'));
		l.qty = v;
	}
	function setPrice(l: CartLine, text: string) {
		const v = parseRupees(text);
		if (v === null) return toast.error(t('Enter a valid price'));
		l.unitPricePaisa = v;
	}
	function step(l: CartLine, by: number) {
		const next = Math.round((l.qty + by) * 1000) / 1000;
		if (next <= 0) cart = cart.filter((x) => x.key !== l.key);
		else l.qty = next;
	}

	function addCustom() {
		const price = parseRupees(customPrice);
		const qty = parseQty(customQty);
		if (!customName.trim() || price === null || qty === null) return toast.error(t('Enter a name, a price and a quantity'));
		cart.push({ key: crypto.randomUUID(), itemId: null, name: customName.trim(), unit: 'pcs', unitPricePaisa: price, qty });
		customName = customPrice = '';
		customQty = '1';
		customOpen = false;
	}

	function stockWarning(l: CartLine): string | null {
		const item = l.itemId ? data.items.find((i) => i.id === l.itemId) : undefined;
		const left = item ? data.stockOf(item) : null;
		const inCart = cart.filter((x) => x.itemId === l.itemId).reduce((s, x) => s + x.qty, 0);
		return left !== null && inCart > left ? t('Only {n} left in stock', { n: formatQty(left, lang) }) : null;
	}

	async function save(payments: { method: PaymentMethod; amountPaisa: number }[]) {
		if (!totals || cart.length === 0) return;
		if (discountInvalid) return toast.error(t('Enter a valid discount'));
		busy = true;
		try {
			const inv = await data.createSale({
				customerId: customer?.id ?? null,
				lines: cart.map((l) => ({ itemId: l.itemId, name: l.name, unit: l.unit, qty: l.qty, unitPricePaisa: l.unitPricePaisa })),
				discountPaisa,
				payments: payments.filter((p) => p.amountPaisa > 0)
			});
			done = inv;
			checkout = qrOpen = creditOpen = false;
			cart = [];
			discountText = '';
			customer = null;
		} catch (e) {
			toast.error(e instanceof SaleError ? t(e.message) : (e as Error).message);
		} finally {
			busy = false;
		}
	}

	const payCash = () => save([{ method: 'CASH', amountPaisa: total }]);
	function payQr() {
		if (qrs.list.length === 0) return toast.info(t('Add your payment QR in Settings first.'));
		activeQr = qrs.list[0]!;
		qrOpen = true;
	}
	const qrReceived = () => save([{ method: activeQr!.provider, amountPaisa: total }]);
	function payCredit() {
		if (!customer) {
			wantCredit = true;
			picking = true;
			return;
		}
		creditOpen = true;
	}
	function confirmCredit() {
		const paid = paidNowText.trim() ? parseRupees(paidNowText) : 0;
		if (paid === null) return toast.error(t('Enter a valid amount'));
		if (paid >= total) return toast.error(t('Paid amount covers the full bill. Use Cash instead.'));
		void save(paid > 0 ? [{ method: 'CASH', amountPaisa: paid }] : []);
	}

	function reset() {
		done = null;
		paidNowText = '';
	}
</script>

{#if done}
	<div class="stack center" style="max-width: 440px; margin: 20px auto">
		<div class="ok" style="font-size: 3.5rem; line-height: 1"><Icon name="ok" size={64} fill /></div>
		<h1>{t('Bill saved')}</h1>
		<div class="card">
			<div class="muted">{done.number}</div>
			<div style="font-size: 2rem; font-weight: 800">{formatNpr(done.totalPaisa, lang)}</div>
			{#if done.duePaisa > 0}<div class="warn bold">{t('On credit: {amount}', { amount: formatNpr(done.duePaisa, lang) })}</div>{/if}
			{#if done.pending}<p class="muted small" style="margin: 6px 0 0">{t('Saved on this device. It will sync automatically.')}</p>{/if}
		</div>
		<a class="btn btn-primary btn-lg" href="/app/invoices/{done.id}"><Icon name="print" size={20} />{t('Print / view bill')}</a>
		<button class="btn btn-lg" onclick={reset}>{t('New sale')}</button>
	</div>
{:else}
	<div class="stack">
		<div class="row">
			<div class="search grow"><Icon name="search" size={18} /><input class="input" type="search" placeholder={t('Search item or scan barcode')} bind:value={q} onkeydown={onSearchKey} autocomplete="off" /></div>
			<button class="btn" onclick={() => (customOpen = true)} aria-label={t('Custom item')}><Icon name="plus" size={18} />{t('Custom')}</button>
		</div>

		{#if !q.trim() && tiles.length}<div class="muted small">{t('Quick pick')}</div>{/if}
		<div class="grid-auto">
			{#each tiles as item (item.id)}
				{@const left = data.stockOf(item)}
				<button class="tile" onclick={() => add(item)}>
					<span class="name">{item.name}</span>
					<span class="row between"><span class="price">{formatNpr(item.pricePaisa, lang)}</span>{#if left !== null}<span class="small" class:danger={left <= (item.lowStock ?? 0)}>{formatQty(left, lang)}</span>{/if}</span>
				</button>
			{:else}
				<p class="muted">{data.items.length === 0 ? t('No items yet. Add items in the Items tab, or use Custom.') : t('No items found')}</p>
			{/each}
		</div>
	</div>

	{#if cart.length}
		<div class="cartbar noprint">
			<button class="btn btn-primary btn-lg btn-block" onclick={() => (checkout = true)}>
				<span>{t('{n} items', { n: cart.length })}</span><span class="grow">·</span><b>{formatNpr(total, lang)}</b><Icon name="next" size={20} />
			</button>
		</div>
	{/if}
{/if}

<Modal open={checkout} title={t('Review and pay')} onclose={() => (checkout = false)} full>
	<div class="stack">
		<ul class="list card flat">
			{#each cart as l, i (l.key)}
				<li style="flex-wrap: wrap">
					<div class="grow" style="min-width: 150px">
						<b>{l.name}</b>
						<div class="row small muted" style="gap: 4px">Rs <input class="input" style="width: 84px; min-height: 32px; padding: 2px 8px" inputmode="decimal" value={l.unitPricePaisa / 100} onchange={(e) => setPrice(l, e.currentTarget.value)} aria-label={t('Price')} /> / {l.unit}</div>
						{#if stockWarning(l)}<div class="warn small">{stockWarning(l)}</div>{/if}
					</div>
					<div class="stepper">
						<button onclick={() => step(l, -1)} aria-label="-"><Icon name="minus" size={16} /></button>
						<input class="input" inputmode="decimal" value={l.qty} onchange={(e) => setQty(l, e.currentTarget.value)} aria-label={t('Quantity')} />
						<button onclick={() => step(l, 1)} aria-label="+"><Icon name="plus" size={16} /></button>
					</div>
					<b style="min-width: 84px; text-align: right">{formatNpr(totals?.lineTotals[i] ?? 0, lang)}</b>
				</li>
			{/each}
		</ul>

		<label class="field"><span>{t('Discount (Rs)')}</span><input class="input" inputmode="decimal" placeholder="0" bind:value={discountText} />{#if discountInvalid}<span class="err">{t('Enter a valid discount')}</span>{/if}</label>

		<div class="card stack" style="gap: 4px">
			{#if totals && (totals.discountPaisa > 0 || totals.vatPaisa > 0)}
				<div class="row between muted"><span>{t('Subtotal')}</span><span>{formatNpr(totals.subtotalPaisa, lang)}</span></div>
				{#if totals.discountPaisa > 0}<div class="row between muted"><span>{t('Discount')}</span><span>-{formatNpr(totals.discountPaisa, lang)}</span></div>{/if}
				{#if totals.vatPaisa > 0}<div class="row between muted"><span>{t('VAT 13%')}</span><span>{formatNpr(totals.vatPaisa, lang)}</span></div>{/if}
			{/if}
			<div class="row between"><b>{t('Total')}</b><b style="font-size: 1.8rem">{formatNpr(total, lang)}</b></div>
		</div>
		{#if !totals}<div class="alert error">{t('The discount is more than the subtotal.')}</div>{/if}

		<div class="row between card" style="padding: 10px 14px">
			<div><span class="muted small">{t('Customer')}</span><br /><b>{customer?.name ?? t('Walk-in customer')}</b></div>
			<div class="row">
				{#if customer}<button class="btn btn-sm" onclick={() => (customer = null)} aria-label={t('Clear cart')}><Icon name="x" size={16} /></button>{/if}
				<button class="btn btn-sm" onclick={() => (picking = true)}>{customer ? t('Change') : t('Choose')}</button>
			</div>
		</div>

		<div class="grid-2" style="grid-template-columns: repeat(3, 1fr)">
			<button class="btn btn-primary pay-btn" disabled={busy || !totals || !data.canWrite} onclick={payCash}><Icon name="money" size={28} />{t('Cash')}</button>
			<button class="btn pay-btn" disabled={busy || !totals || !data.canWrite} onclick={payQr}><Icon name="mobile" size={28} />{t('QR')}</button>
			<button class="btn pay-btn" disabled={busy || !totals || !data.canWrite} onclick={payCredit}><Icon name="book" size={28} />{t('Credit')}</button>
		</div>
		{#if !data.canWrite}<div class="alert error">{t('Your plan has expired. Renew to create new bills.')}</div>{/if}
		<button class="btn btn-ghost" onclick={() => { cart = []; checkout = false; }}>{t('Clear cart')}</button>
	</div>
</Modal>

<Modal open={picking} title={t('Choose customer')} onclose={() => { picking = false; wantCredit = false; }}>
	<CustomerPicker onpick={(c) => { customer = c; picking = false; if (wantCredit) { wantCredit = false; creditOpen = true; } }} />
</Modal>

<Modal open={qrOpen} title={t('Scan to pay')} onclose={() => (qrOpen = false)} full>
	<div class="stack center">
		{#if qrs.list.length > 1}
			<div class="tabs" style="justify-content: center">
				{#each qrs.list as qr}<button class="chip" class:active={activeQr?.id === qr.id} onclick={() => (activeQr = qr)}>{qr.label}</button>{/each}
			</div>
		{/if}
		{#if activeQr}
			<img class="qr-img" src={activeQr.dataUrl} alt={t('Payment QR code for {name}', { name: activeQr.label })} />
			{#if activeQr.accountName}<div class="muted">{activeQr.accountName}</div>{/if}
		{/if}
		<div style="font-size: 2.4rem; font-weight: 800">{formatNpr(total, lang)}</div>
		<button class="btn btn-primary btn-lg" disabled={busy} onclick={qrReceived}><Icon name="check" size={20} />{t('Payment received')}</button>
	</div>
</Modal>

<Modal open={creditOpen} title={t('Sell on credit')} onclose={() => (creditOpen = false)}>
	<div class="stack">
		<div class="card"><span class="muted small">{t('Customer')}</span><br /><b>{customer?.name}</b>{#if customer}<div class="small muted">{t('Already owes {amount}', { amount: formatNpr(Math.max(0, data.balanceOf(customer)), lang) })}</div>{/if}</div>
		<div class="row between"><span>{t('Bill total')}</span><b>{formatNpr(total, lang)}</b></div>
		<label class="field"><span>{t('Paid now (Rs), optional')}</span><input class="input" inputmode="decimal" placeholder="0" bind:value={paidNowText} /></label>
		<button class="btn btn-primary btn-lg" disabled={busy} onclick={confirmCredit}>{t('Save on credit')}</button>
	</div>
</Modal>

<Modal open={customOpen} title={t('Custom item')} onclose={() => (customOpen = false)}>
	<div class="stack">
		<label class="field"><span>{t('Name')}</span><input class="input" maxlength="120" bind:value={customName} /></label>
		<div class="grid-2">
			<label class="field"><span>{t('Price (Rs)')}</span><input class="input" inputmode="decimal" bind:value={customPrice} /></label>
			<label class="field"><span>{t('Quantity')}</span><input class="input" inputmode="decimal" bind:value={customQty} /></label>
		</div>
		<button class="btn btn-primary" onclick={addCustom}>{t('Add to bill')}</button>
	</div>
</Modal>
