/** Turns the messages the feed importer writes into plain English with a fix. Used on the Property feed page, the overview and the support assistant. */
export type Explained = { what: string; fix?: string };

const RULES: { re: RegExp; make: (m: RegExpMatchArray) => Explained }[] = [
  { re: /(\d+) photos? (?:was|were) named in the file but not found/i, make: (m) => ({ what: `${m[1]} photo${m[1] === '1' ? ' was' : 's were'} named in your file but not found.`, fix: 'Check the photo names in the file match the files in your zip exactly (capital letters do not matter), or send full https:// web addresses instead.' }) },
  { re: /(\d+) propert(?:y|ies) could not be placed on the map/i, make: (m) => ({ what: `${m[1]} propert${m[1] === '1' ? 'y' : 'ies'} could not be placed on the map. They are still listed.`, fix: 'Check POSTCODE1 and POSTCODE2 hold a full, valid postcode for those properties.' }) },
  { re: /(\d+) rows? (?:was|were) too short/i, make: (m) => ({ what: `${m[1]} row${m[1] === '1' ? ' was' : 's were'} too short to read and skipped.`, fix: "The file may have been cut off, or uses a different field separator. The header should say EOF : '^' and EOR : '~'." }) },
  { re: /no AGENT_REF|no property reference/i, make: () => ({ what: 'A row had no AGENT_REF (your own reference for the property) and was skipped.', fix: 'Every property needs a unique AGENT_REF. The same reference updates the same listing next time.' }) },
  { re: /does not look like a BLM file/i, make: () => ({ what: 'The file does not look like a BLM file.', fix: 'Send the BLM export from your software, not a spreadsheet. It needs #DEFINITION# and #DATA# sections.' }) },
  { re: /field list in the file is empty/i, make: () => ({ what: 'The list of fields at the top of the file is empty.', fix: 'Check the export includes its #DEFINITION# line.' }) },
  { re: /had no properties|no_properties/i, make: () => ({ what: 'The file had no properties, so nothing was changed.', fix: 'Your existing listings were left alone. Check your software is exporting the right branch and status.' }) },
  { re: /too_many_properties/i, make: () => ({ what: 'The file has more than 3,000 properties, so it was not imported.', fix: 'Ask the Homeverb team if you need to send more than 3,000 in one file.' }) },
  { re: /Only the first (\d+) photos were stored/i, make: (m) => ({ what: `Only the first ${m[1]} photos in the file were stored.`, fix: 'Send photos as https:// web addresses, which have no limit, or split the upload.' }) },
  { re: /Photo storage is not connected/i, make: () => ({ what: 'Photos sent as files were skipped.', fix: 'This is a problem on our side. Send the question to the Homeverb team.' }) },
  { re: /Some photos could not be read from the zip/i, make: () => ({ what: 'Some photos could not be read from the zip.', fix: 'Check the zip is not damaged and the photos are jpg, png, webp or gif.' }) },
  { re: /There is no \.blm file inside that zip/i, make: () => ({ what: 'There was no .blm file inside the zip.', fix: 'Put the .blm file in the zip, next to the photos.' }) },
  { re: /Property ([^\s:]+): ([^;]+)/i, make: (m) => ({ what: `Property ${m[1]} could not be saved: ${m[2].trim().slice(0, 160)}.`, fix: 'Check the values in that row. Price, bedrooms and bathrooms must be plain numbers, and dates must look like 2027-01-15 or 15/01/2027.' }) },
];

export function explainMessage(message: string | null | undefined): Explained[] {
  const text = String(message || '').trim();
  if (!text || /^import completed\.?$/i.test(text)) return [];
  const out: Explained[] = [];
  for (const r of RULES) {
    const m = text.match(r.re);
    if (m) out.push(r.make(m));
  }
  if (!out.length && !/^import completed/i.test(text)) out.push({ what: text.slice(0, 300) });
  return out;
}

const FRIENDLY: Record<number, string> = { 402: 'The upload was refused because the agency has not set up its Homeverb subscription yet.', 400: 'The upload was empty or had no usable file in it.', 413: 'The file was over 90 MB.', 422: 'The file was not a readable BLM, or had no properties.', 500: 'We could not save the file.' };
export function explainAttempt(status: number, error: string | null | undefined): Explained {
  const e = explainMessage(error);
  if (e.length) return e[0];
  return { what: error && error.length < 200 ? error : FRIENDLY[status] || `The upload was rejected (status ${status}).`, fix: status === 402 ? 'An owner or manager can set up the Direct Debit under Subscription in the dashboard. Uploads are accepted straight after.' : status === 413 ? 'Send a smaller file, or send photos as https:// web addresses.' : status === 500 ? 'Try again. If it keeps happening, send the question to the Homeverb team.' : undefined };
}

export const QUIET_DAYS = 7;
export const daysSince = (iso: string | null | undefined) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) : null);
