import type { Handle } from '@sveltejs/kit/hooks';

// Nepali pages (/ne/...) must declare lang="ne" so search engines and screen readers pick the right language.
export const handle: Handle = ({ event, resolve }) => {
	const nepali = event.url.pathname === '/ne' || event.url.pathname.startsWith('/ne/');
	return resolve(event, {
		transformPageChunk: ({ html }) => (nepali ? html.replace('<html lang="en">', '<html lang="ne">') : html)
	});
};
