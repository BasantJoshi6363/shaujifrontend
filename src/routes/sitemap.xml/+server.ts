import { SITE_URL } from '$lib/config';
import { LANGS, PUBLIC_PATHS, prefix } from '$lib/site/pages';

export const prerender = true;

export const GET = () => {
	const urls = PUBLIC_PATHS.flatMap((path) =>
		LANGS.map((lang) => {
			const loc = `${SITE_URL}${prefix(lang)}${path}` || SITE_URL;
			const alts = LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE_URL}${prefix(l)}${path}"/>`).join('');
			return `<url><loc>${loc}</loc>${alts}<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${path}"/></url>`;
		})
	);
	const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`;
	return new Response(xml, { headers: { 'content-type': 'application/xml' } });
};
