/**
 * Conveyancers get their own address (conveyancers.homeverb.co.uk) like agents and brokers.
 * Keep this false until the DNS record and the Cloudflare Pages custom domain exist; flipping it on earlier would send people to an address that does not load.
 */
export const CONVEYANCER_HOST_LIVE = false;
export const CONVEYANCER_ORIGIN = CONVEYANCER_HOST_LIVE ? 'https://conveyancers.homeverb.co.uk' : '';
/** Paths that belong to the conveyancer area (the public directory /conveyancers and /conveyancers/[slug] stay on the main site). */
export const isConveyancerAreaPath = (p: string) => p === '/conveyancers/manage' || p.startsWith('/conveyancers/manage/') || p === '/conveyancers/join' || p.startsWith('/conveyancers/claim/');
