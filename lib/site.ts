export const SITE_NAME = 'Homeverb';
/** Set NEXT_PUBLIC_CONTACT_EMAIL in Cloudflare Pages to show a contact address on the legal pages. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';
export const LEGAL_UPDATED = '24 December 2026';

/** Public address of the site. Override with NEXT_PUBLIC_SITE_URL if it ever moves. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://homeverb.co.uk').replace(/\/$/, '');
