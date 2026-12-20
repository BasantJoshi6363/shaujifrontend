import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	// English pages live at /, Nepali pages at /ne
	lang: (param) => (param === 'ne' ? param : undefined)
});
