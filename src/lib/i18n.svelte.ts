import type { Lang } from './types';
import { ne } from './i18n/ne';
import { toNeDigits } from './money';

const KEY = 'shauji_lang';

class I18n {
	lang = $state<Lang>('en');

	init() {
		try {
			const saved = localStorage.getItem(KEY);
			if (saved === 'ne' || saved === 'en') this.lang = saved;
			else if (navigator.language?.toLowerCase().startsWith('ne')) this.lang = 'ne';
		} catch {
			/* storage blocked */
		}
	}
	set(lang: Lang) {
		this.lang = lang;
		try {
			localStorage.setItem(KEY, lang);
		} catch {
			/* ignore */
		}
		document.documentElement.lang = lang;
	}
	/** The English text is the key. Missing translations fall back to English. */
	t = (text: string, vars?: Record<string, string | number>): string => {
		let s = this.lang === 'ne' ? (ne[text] ?? text) : text;
		if (vars) {
			s = s.replace(/\{(\w+)\}/g, (_, k: string) => {
				const v = vars[k];
				return v === undefined ? `{${k}}` : this.lang === 'ne' ? toNeDigits(String(v)) : String(v);
			});
		}
		return s;
	};
}
export const i18n = new I18n();
export const t = (text: string, vars?: Record<string, string | number>) => i18n.t(text, vars);
