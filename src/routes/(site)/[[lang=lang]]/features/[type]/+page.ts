import { error } from '@sveltejs/kit';
import { FEATURE_SLUGS, type FeatureSlug } from '$lib/site/pages';

export const load = ({ params }) => {
	if (!FEATURE_SLUGS.includes(params.type as FeatureSlug)) error(404, 'Page not found');
	return { type: params.type as FeatureSlug };
};
