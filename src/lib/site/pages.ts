export const LANGS = ['en', 'ne'] as const;
export const FEATURE_SLUGS = ['general-store', 'clothes-store', 'beauty-parlour', 'gym'] as const;
export type FeatureSlug = (typeof FEATURE_SLUGS)[number];

/** Every public page (path without the language prefix). Used by the sitemap and the footer links. */
export const PUBLIC_PATHS = ['', '/pricing', ...FEATURE_SLUGS.map((s) => `/features/${s}`)];
export const prefix = (lang: 'en' | 'ne') => (lang === 'ne' ? '/ne' : '');
