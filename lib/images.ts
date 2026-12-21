/** All Homeverb images live in Cloudflare R2 (bucket homeverb-images), served from this address. */
export const IMAGES_URL = (process.env.NEXT_PUBLIC_IMAGES_URL || 'https://images.homeverb.co.uk').replace(/\/$/, '');
export const img = (path: string) => `${IMAGES_URL}/${path.replace(/^\//, '')}`;
