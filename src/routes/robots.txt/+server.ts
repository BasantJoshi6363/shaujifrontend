import { SITE_URL } from '$lib/config';

export const prerender = true;

export const GET = () =>
	new Response(
		['User-agent: *', 'Allow: /', 'Disallow: /app', 'Disallow: /login', 'Disallow: /register', 'Disallow: /verify-email', 'Disallow: /accept-invite', '', `Sitemap: ${SITE_URL}/sitemap.xml`, ''].join('\n'),
		{ headers: { 'content-type': 'text/plain' } }
	);
