<script lang="ts">
	// Remix Icon (icon font). Names below map to the glyphs in src/remix.css.
	// To use another glyph: add it here, then copy its `.ri-<name>-line:before` rule from
	// node_modules/remixicon/fonts/remixicon.css into src/remix.css (kept small on purpose, see that file).
	let { name, size = 20, fill = false }: { name: string; size?: number; fill?: boolean } = $props();

	const alias: Record<string, string> = {
		home: 'home-5', cart: 'shopping-cart-2', users: 'group', box: 'archive', menu: 'menu', chart: 'bar-chart-2',
		gear: 'settings-3', search: 'search', plus: 'add', print: 'printer', chat: 'chat-3', cloud: 'cloud', x: 'close',
		check: 'check', back: 'arrow-left-s', phone: 'phone', qr: 'qr-code', bills: 'file-list-3', logout: 'logout-box-r',
		next: 'arrow-right-s', down: 'arrow-down-s', whatsapp: 'whatsapp', wallet: 'wallet-3', book: 'book-open',
		offline: 'wifi-off', store: 'store-2', user: 'user', shield: 'shield-check', help: 'question', refresh: 'refresh',
		alert: 'error-warning', globe: 'global', receipt: 'receipt', delete: 'delete-bin-6', calendar: 'calendar-2',
		team: 'team', mobile: 'smartphone', card: 'bank-card', infinity: 'infinity', ok: 'checkbox-circle', tag: 'price-tag-3',
		edit: 'pencil', stock: 'stack', info: 'information', flash: 'flashlight', money: 'money-rupee-circle', clothes: 't-shirt',
		beauty: 'scissors-2', gym: 'run', flag: 'map-pin-2', minus: 'subtract', send: 'send-plane-2'
	};
	const glyph = $derived(alias[name] ?? name);
</script>

<i class="icon ri-{glyph}-{fill ? 'fill' : 'line'}" style="font-size: {size}px" aria-hidden="true"></i>
