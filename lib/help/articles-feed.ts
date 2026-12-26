import type { HelpArticle } from './types';

const GUIDE = 'The full reference is the Feed guide at homeverb.co.uk/feed-guide.';

export const FEED_ARTICLES: HelpArticle[] = [
  {
    slug: 'connect-your-feed', category: 'feed', audience: 'agents',
    title: 'How to connect your property feed',
    summary: 'Your private feed address, and how your software sends listings to it.',
    keywords: 'feed blm connect address key url software import rightmove format setup send listings',
    body: `Homeverb reads the standard UK BLM property feed, the Rightmove format. Your software sends a file, and Homeverb creates, updates and takes off listings to match it.

1. Open Property feed in the dashboard. Your private feed address is already there. Use Show or Copy.
2. Give the address to your software supplier. "Copy message for my supplier" on the overview writes the message for you.
3. Send the full file whenever your listings change.

The private key in the address is the only credential, so keep it private. ${GUIDE}`,
    related: ['send-feed-to-supplier', 'feed-new-address', 'upload-file-by-hand', 'feed-check-your-file'],
  },
  {
    slug: 'send-feed-to-supplier', category: 'feed', audience: 'agents',
    title: 'What to tell your software supplier',
    summary: 'The details your supplier or IT team needs.',
    keywords: 'supplier software provider vendor expert agent crm what to tell send address test environment',
    body: `Your supplier needs three things:
- The address: https://homeverb.co.uk/api/feed/ followed by your private key, from the Property feed page. POST, or PUT, to it.
- The file: a .blm file, a .zip with the .blm and photos, or a multipart upload with the file in a field called "file". Up to 90 MB and 3,000 properties per file.
- The rule: send the FULL file every time. Properties missing from the file are taken off Homeverb.

"Copy message for my supplier" on the dashboard overview gives you ready-made wording. Your supplier can also read the Feed guide at homeverb.co.uk/feed-guide.

Homeverb has not been certified by any software supplier and does not name supported suppliers. If your supplier needs a different format or a test environment, ask the Homeverb team from the Help button.`,
    related: ['connect-your-feed', 'feed-check-your-file'],
  },
  {
    slug: 'feed-new-address', category: 'feed', audience: 'agents',
    title: 'Make a new feed address',
    summary: 'When and how to replace your private feed address.',
    keywords: 'new address change key regenerate reset leaked replace feed url secret',
    body: `Anyone with your feed address can send listings for your agency. If it has leaked, or you changed supplier, choose "New address" on the Property feed page.

The old address stops working straight away and your supplier needs the new one. A 401 reply means the key is wrong, has been replaced, or the feed was switched off.`,
    related: ['feed-rejected-401', 'send-feed-to-supplier'],
  },
  {
    slug: 'feed-no-file-7-days', category: 'feed', audience: 'agents',
    title: 'The "no file for 7 days" warning',
    summary: 'What it means when Homeverb has not received a file.',
    keywords: 'warning 7 days no file stale not received feed quiet nothing arrived last import',
    body: `If no file has reached Homeverb for 7 days, the dashboard overview and the Property feed page show a warning. If the latest upload was rejected, they show that too.

1. Check that your software is switched on to send to Homeverb.
2. Check it is using your current feed address. A replaced address returns 401.
3. Look at "Uploads that were rejected" on the Property feed page for the reason.

You can send a file yourself at any time with "Send a file now".`,
    related: ['feed-rejected-401', 'upload-file-by-hand'],
  },
  {
    slug: 'feed-rejected-401', category: 'feed', audience: 'agents',
    title: 'A feed upload was rejected (401, 400, 413, 422)',
    summary: 'What each reply code means and how to fix it.',
    keywords: 'rejected error 401 400 413 422 500 upload failed reply code unauthorised too large not readable',
    body: `The Property feed page lists "Uploads that were rejected" with the reason, in plain English. Nothing changes on Homeverb for a rejected upload.

- 200: saved. The reply says how many were created, updated and taken off.
- 400: empty upload, no file in the "file" field, no .blm inside the zip, or the zip could not be opened.
- 401: the key is not valid or the feed is off. Someone may have made a new address.
- 413: the upload is over 90 MB.
- 422: not a readable BLM, or no properties in it.
- 500: could not be saved. Try again.

Uploads sent with a wrong or replaced key cannot be seen by Homeverb, so they will not appear in the rejected list. ${GUIDE}`,
    related: ['feed-new-address', 'feed-check-your-file'],
  },
  {
    slug: 'feed-listing-taken-off', category: 'feed', audience: 'agents',
    title: 'A listing disappeared after a feed upload',
    summary: 'Why a property was taken off and how to bring it back.',
    keywords: 'disappeared removed taken off gone missing vanished listing feed partial file unpublished hidden',
    body: `Homeverb treats each file as the full list. A property is taken off when it is missing from the latest file, or marked unpublished (PUBLISHED_FLAG 0) or hidden (HIDDEN 1 or Y). Sold and let properties stay.

To bring it back, make sure the property is in your next full file and is published. Check that your software is sending every property, not just the ones that changed.`,
    related: ['why-listings-not-public', 'feed-check-your-file'],
  },
  {
    slug: 'feed-photos-missing', category: 'feed', audience: 'agents',
    title: 'Photos missing from feed listings',
    summary: 'Why feed photos do not show and how to fix them.',
    keywords: 'photos missing images not showing feed zip file names media_image url broken',
    body: `Photos go in MEDIA_IMAGE_00 to MEDIA_IMAGE_59.

- Full https:// addresses: Homeverb links to them, so the addresses must be reachable.
- File names: include the files in the zip. Names are matched ignoring capital letters, and Homeverb stores its own copy. The reply says how many were not found.
- http:// addresses are flagged by "Check your file".

Photo types are jpg, png, webp and gif. Floorplans use MEDIA_FLOORPLAN_00 and virtual tours MEDIA_VIRTUAL_TOUR_00.`,
    related: ['feed-check-your-file', 'photos'],
  },
  {
    slug: 'feed-not-on-map', category: 'feed', audience: 'agents',
    title: 'A property is missing from the map',
    summary: 'Map positions come from the postcode.',
    keywords: 'map missing pin location postcode coordinates not on map latitude',
    body: `Homeverb works out map positions from the postcode. Do not send coordinates.

If a property is missing from the map, check that POSTCODE1 and POSTCODE2 together make a full, valid postcode. A postcode that is not recognised leaves that property off the map. "Check your file" flags unrecognised or badly formed postcodes.`,
    related: ['feed-check-your-file'],
  },
  {
    slug: 'feed-check-your-file', category: 'feed', audience: 'agents',
    title: 'Check your file before you send it',
    summary: 'Use the file checker to find problems without publishing anything.',
    keywords: 'check file validate test checker problems errors duplicates agent_ref preview dry run',
    body: `"Check your file" is on the Feed guide and the Property feed page. It reads your file the way the real import does and lists problems: a missing AGENT_REF, duplicate references, no price, no photos, unrecognised or badly formed postcodes, photos named but missing from the zip, http:// photo addresses and fields Homeverb ignores.

Nothing is saved or published and no key is needed. Software teams can POST the file to https://homeverb.co.uk/api/feed-check and read the JSON report. Up to 20 checks an hour, files up to 25 MB.

A sample file with four test rows can be downloaded from the Feed guide. Send it only before your agency is approved: the next real upload takes the sample rows off because they are not in it.`,
    related: ['connect-your-feed', 'feed-rejected-401'],
  },
  {
    slug: 'upload-file-by-hand', category: 'feed', audience: 'agents',
    title: 'Send a feed file yourself',
    summary: 'Upload a BLM file from the Property feed page.',
    keywords: 'upload file manually by hand send a file now blm zip drag',
    body: `On the Property feed page choose "Send a file now". It is processed exactly like a feed from your software, so listings missing from the file are taken off.

The result appears under the import list on the same page, with a plain-English explanation of anything that went wrong.`,
    related: ['feed-listing-taken-off', 'feed-check-your-file'],
  },
  {
    slug: 'feed-fields', category: 'feed', audience: 'agents',
    title: 'Which feed fields does Homeverb read?',
    summary: 'The required field and the fields that matter most.',
    keywords: 'fields agent_ref price trans_type_id status_id bedrooms tenure features description qualifier rent frequency',
    body: `Required: AGENT_REF, your own unique reference for each property. The same reference updates the same listing. A row without one is skipped.

Commonly used: TRANS_TYPE_ID (1 sale, 2 letting; missing is treated as sale), PRICE, PRICE_QUALIFIER, STATUS_ID, ADDRESS_1, TOWN, POSTCODE1 and POSTCODE2, DISPLAY_ADDRESS, PROPERTY_SUB_ID, BEDROOMS, BATHROOMS, TENURE_TYPE_ID, FEATURE1 to FEATURE20, SUMMARY and DESCRIPTION.

Other fields in the file are ignored, so sending your usual export is fine. The Feed guide at homeverb.co.uk/feed-guide has the complete list.`,
    related: ['feed-check-your-file'],
  },
];
