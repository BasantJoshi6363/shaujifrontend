import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';

// Keeps the app shell on the device so the signed-in app opens with no internet.
// Calls to the API are on another address and are never touched here.
const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `shauji-${version}`;
const ASSETS: string[] = [...immutable, ...assets].map((a) => '/' + a.path.replace(/^\//, ''));
const SHELL = '/200.html';
const APP_PATHS = ['/login', '/register', '/verify-email', '/accept-invite'];

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE);
			await cache.addAll(ASSETS);
			try {
				await cache.add(SHELL);
			} catch {
				/* the shell is only available in a production build */
			}
			await sw.skipWaiting();
		})()
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
			await sw.clients.claim();
		})()
	);
});

sw.addEventListener('fetch', (event) => {
	const req = event.request;
	if (req.method !== 'GET') return;
	const url = new URL(req.url);
	if (url.origin !== sw.location.origin) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			if (ASSETS.includes(url.pathname)) {
				const hit = await cache.match(url.pathname);
				if (hit) return hit;
			}
			try {
				return await fetch(req);
			} catch {
				const hit = await cache.match(req);
				if (hit) return hit;
				const isApp = url.pathname.startsWith('/app') || APP_PATHS.includes(url.pathname);
				if (req.mode === 'navigate' && isApp) {
					const shell = await cache.match(SHELL);
					if (shell) return shell;
				}
				return new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain' } });
			}
		})()
	);
});
