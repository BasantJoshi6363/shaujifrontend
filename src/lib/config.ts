export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5100').replace(/\/$/, '');
export const SITE_URL = (import.meta.env.VITE_SITE_URL ?? 'https://shauji.com').replace(/\/$/, '');
export const SUPPORT_WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP ?? '9779800000000';
export const BRAND = 'shaujidotcom';
export const PAY_INSTRUCTIONS = import.meta.env.VITE_PAY_INSTRUCTIONS ?? 'Pay to the shaujidotcom eSewa / Fonepay QR or bank account, then enter the transaction ID below. Message us on WhatsApp if you need the payment details.';
export const PAY_QR_URL = import.meta.env.VITE_PAY_QR_URL ?? '';
