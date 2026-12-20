import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			// Public pages are prerendered to plain HTML (SEO). The signed-in app (/app, /login, ...)
			// is a client-side app served through the 200.html fallback.
			adapter: adapter({ pages: 'build', assets: 'build', fallback: '200.html', precompress: false, strict: true }),
			// Kit 3 replaced $lib with #lib; the alias keeps the familiar import style.
			alias: { $lib: 'src/lib' },
			prerender: { handleHttpError: 'fail', handleMissingId: 'fail' }
		})
	]
});
