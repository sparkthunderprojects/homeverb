export const runtime = 'edge';
import type { Metadata } from 'next';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SupportChat } from '@/components/support/support-chat';
import { FeedChecker } from '@/components/feeds/feed-checker';

export const metadata: Metadata = {
  title: 'Connect your listings to Homeverb: BLM feed guide for agencies and software teams',
  description: 'How to send your property listings to Homeverb. The feed address, file format, photos, field reference, replies and a sample file.',
  alternates: { canonical: '/feed-guide' },
};

const C = ({ children }: { children: React.ReactNode }) => <code className="rounded-[3px] bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-900">{children}</code>;
const H2 = ({ id, children, lead }: { id: string; children: React.ReactNode; lead?: string }) => (
  <>
    <h2 id={id} className="mt-12 scroll-mt-6 text-[26px] font-semibold tracking-tight text-slate-900">{children}</h2>
    {lead && <p className="mb-4 mt-1 text-slate-600">{lead}</p>}
  </>
);
const Table = ({ head, rows, widths }: { head: string[]; rows: React.ReactNode[][]; widths?: string[] }) => (
  <div className="overflow-x-auto"><table className="w-full border border-slate-200 bg-white text-sm">
    <thead><tr>{head.map((h, i) => <th key={h} style={widths?.[i] ? { width: widths[i] } : undefined} className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-left font-semibold text-slate-700">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-slate-100 align-top last:border-0">{r.map((c, j) => <td key={j} className="px-3 py-2 text-slate-700">{c}</td>)}</tr>)}</tbody>
  </table></div>
);
const Pre = ({ children }: { children: string }) => <pre className="my-3 overflow-x-auto rounded-[3px] bg-[#0f2a2c] p-4 font-mono text-[13px] leading-relaxed text-teal-50">{children}</pre>;

const NAV = [['overview', 'Overview'], ['agency', 'For the agency'], ['software', 'For your software team'], ['photos', 'Photos and floorplans'], ['fields', 'Field reference'], ['replies', 'Replies and errors'], ['check', 'Check your file'], ['sample', 'Test with a sample file'], ['trouble', 'Troubleshooting'], ['help', 'Ask for help']];

export default function FeedGuidePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <section className="bg-[#124E50] px-5 py-11 text-white sm:px-10">
        <div className="mx-auto max-w-[1180px]">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Connect your listings to Homeverb</h1>
          <p className="mt-3 max-w-3xl text-lg text-teal-50">For estate agencies and the software teams who run their property feeds. Homeverb reads the standard UK BLM feed, the Rightmove format, and updates your listings each time a file arrives.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="https://agents.homeverb.co.uk/signup" className="rounded-[3px] bg-white px-4 py-2.5 text-sm font-semibold text-[#124E50]">Claim your agency</a>
            <a href="/sample-feed.blm" download className="rounded-[3px] border border-white/45 px-4 py-2.5 text-sm font-semibold text-white">Download a sample file</a>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1180px] gap-12 px-5 py-9 sm:px-10 lg:grid-cols-[210px_minmax(0,1fr)]">
        <nav aria-label="On this page" className="hidden text-sm lg:sticky lg:top-5 lg:block lg:self-start">
          <p className="mb-2 font-semibold text-slate-900">On this page</p>
          {NAV.map(([id, label]) => <a key={id} href={`#${id}`} className="block border-l border-slate-300 py-1.5 pl-3 text-slate-600 hover:border-[#124E50] hover:text-slate-900">{label}</a>)}
        </nav>

        <main className="min-w-0">
          <div id="overview" className="grid scroll-mt-6 border border-slate-200 bg-white sm:grid-cols-3">
            <div className="p-4"><p className="mb-1 text-[13px] text-slate-500">Where to send</p><span className="break-all"><C>POST https://homeverb.co.uk/api/feed/&lt;your private key&gt;</C></span></div>
            <div className="border-t border-slate-200 p-4 sm:border-l sm:border-t-0"><p className="mb-1 text-[13px] text-slate-500">What to send</p>A <C>.blm</C> file, or a <C>.zip</C> with the .blm and your photos. Up to 90 MB.</div>
            <div className="border-t border-slate-200 p-4 sm:border-l sm:border-t-0"><p className="mb-1 text-[13px] text-slate-500">How often</p>Whenever your listings change. Send the full file each time.</div>
          </div>

          <H2 id="agency" lead="Four steps. Most of it is already done for you when you claim your agency.">For the agency</H2>
          <ol className="border-t border-slate-200">
            {[
              ['Claim your agency', 'Create an account at agents.homeverb.co.uk and claim your branch. If your confirmed email matches your agency website, you are approved straight away. Otherwise we check the claim by hand, and your listings stay private until then.'],
              ['Find your private feed address', <>It is created for you when you claim. Open <b>Property feed</b> in your dashboard to see and copy it. Keep it private: anyone with the address can send listings for your agency.</>],
              ['Send the message to your software supplier', 'The dashboard has a ready-written message with your address in it. Copy it, or open it in your email, and send it to your supplier. Or upload a file yourself from the same page.'],
              ['Check the result', 'After each file arrives, the Property feed page shows how many listings were added, updated and taken off, and anything we could not read.'],
            ].map(([t, b], i) => (
              <li key={i} className="grid grid-cols-[34px_1fr] gap-3 border-b border-slate-200 py-4">
                <span className="flex h-[26px] w-[26px] items-center justify-center rounded-[3px] bg-[#124E50] text-[13px] font-bold text-white">{i + 1}</span>
                <div><p className="font-semibold text-slate-900">{t}</p><p className="mt-0.5 text-slate-600">{b}</p></div>
              </li>
            ))}
          </ol>

          <H2 id="software" lead="Everything needed to send a feed, with no account or sign-in on our side.">For your software team</H2>
          <Table head={['Item', 'Detail']} widths={['170px']} rows={[
            ['Method', <><C>POST</C> (<C>PUT</C> is accepted too). A <C>GET</C> returns 405.</>],
            ['Address', <><C>https://homeverb.co.uk/api/feed/&lt;64-character private key&gt;</C>. One key per agency, taken from the agency&apos;s dashboard.</>],
            ['Authentication', 'The key in the address is the only credential. There is no username, password or header to set.'],
            ['Body', <>One of: the raw <C>.blm</C> file; a <C>.zip</C> containing the .blm and photos; or a multipart form upload with the file in a field called <C>file</C>.</>],
            ['Size limits', '90 MB per upload and up to 3,000 properties per file. Up to 600 photos stored per upload, each up to 8 MB (jpg, png, webp or gif).'],
            ['File format', <>BLM version 3 with the usual header (<C>EOF : &apos;^&apos;</C>, <C>EOR : &apos;~&apos;</C>). UTF-8 or Windows-1252 text.</>],
            ['Full file each time', 'Every upload replaces the agency\'s feed. Properties missing from the file are taken off Homeverb. Sold and let properties stay.'],
            ['Map positions', 'Worked out from the postcode. You do not need to send coordinates.'],
          ]} />
          <h3 className="mb-1 mt-6 font-semibold text-slate-900">Examples</h3>
          <Pre>{`# a .blm file
curl -X POST --data-binary @properties.blm \\
  https://homeverb.co.uk/api/feed/<your private key>

# a zip with the .blm and photos
curl -X POST -F "file=@export.zip" \\
  https://homeverb.co.uk/api/feed/<your private key>`}</Pre>

          <H2 id="photos" lead="Two ways to send them. Use whichever your software already does.">Photos and floorplans</H2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Web addresses</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600"><li>Put full <C>https://</C> addresses in <C>MEDIA_IMAGE_00</C> to <C>MEDIA_IMAGE_59</C>.</li><li>The photos stay where they are and Homeverb links to them.</li><li>Keep the addresses live for as long as the property is listed.</li></ul></div>
            <div className="border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Files inside the zip</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600"><li>Put file names in the same fields and include the files in the zip.</li><li>Names are matched without regard to capital letters.</li><li>Homeverb stores its own copy.</li></ul></div>
          </div>
          <p className="mt-3 text-slate-600">Captions go in <C>MEDIA_IMAGE_TEXT_00</C> onwards. The floorplan goes in <C>MEDIA_FLOORPLAN_00</C>, and a virtual tour link (<C>https://</C>) in <C>MEDIA_VIRTUAL_TOUR_00</C>.</p>

          <H2 id="fields" lead="The fields Homeverb reads. Anything else in the file is ignored, so sending your usual export is fine.">Field reference</H2>
          <Table head={['Field', 'Needed', 'What Homeverb does with it']} widths={['210px', '110px']} rows={[
            [<C key="a">AGENT_REF</C>, 'Required', 'Your own unique reference for the property. The same reference updates the same listing. A row without one is skipped.'],
            [<C key="b">TRANS_TYPE_ID</C>, 'Recommended', '1 for sales, 2 for lettings. Left out, the row is treated as a sale.'],
            [<><C>PRICE</C>, <C>PRICE_QUALIFIER</C></>, 'Recommended', 'Qualifier codes: 2 Guide price, 3 Fixed price, 4 Offers in excess of, 5 Offers in the region of, 10 Offers over.'],
            [<C key="c">LET_RENT_FREQUENCY</C>, 'Lettings', '0 weekly, 2 quarterly, 3 yearly. Rents are shown per month.'],
            [<C key="d">STATUS_ID</C>, 'Recommended', '0 available. 1, 2, 3 and 4 are shown as under offer. 5 is let.'],
            [<><C>PUBLISHED_FLAG</C>, <C>HIDDEN</C></>, 'No', <><C>PUBLISHED_FLAG</C> 0, or <C>HIDDEN</C> set to 1 or Y, takes the property off Homeverb.</>],
            [<><C>ADDRESS_1</C>, <C>ADDRESS_2</C>, <C>TOWN</C>, <C>ADDRESS_4</C></>, 'Recommended', <>Address lines, town and county. <C>DISPLAY_ADDRESS</C> is used as the listing title.</>],
            [<><C>POSTCODE1</C>, <C>POSTCODE2</C></>, 'Recommended', 'Outward and inward parts. Used to place the property on the map.'],
            [<C key="e">PROPERTY_SUB_ID</C>, 'Recommended', 'Mapped to terraced, semi-detached, detached, flat or bungalow.'],
            [<><C>BEDROOMS</C>, <C>BATHROOMS</C>, <C>LIVING_ROOMS</C></>, 'Recommended', 'Counts.'],
            [<C key="f">TENURE_TYPE_ID</C>, 'No', '1 freehold, 2 leasehold.'],
            [<><C>LET_FURN_ID</C>, <C>LET_DATE_AVAILABLE</C></>, 'Lettings', '0 furnished, 1 part furnished, 2 unfurnished. Date as 2027-01-15 or 15/01/2027.'],
            [<><C>FEATURE1</C> to <C>FEATURE20</C></>, 'No', 'Key features, one per field.'],
            [<><C>SUMMARY</C>, <C>DESCRIPTION</C></>, 'Recommended', 'HTML tags are removed. Line breaks are kept.'],
            [<><C>NEW_HOME_FLAG</C>, <C>BRANCH_ID</C></>, 'No', 'New home marker, and your branch identifier.'],
          ]} />

          <H2 id="replies" lead="Every upload gets a reply you can log.">Replies and errors</H2>
          <Table head={['Status', 'Meaning']} widths={['90px']} rows={[
            [<b key="1" className="text-emerald-700">200</b>, 'Saved. The reply says how many properties were created, updated and taken off, how many photos were stored, and lists any notes.'],
            [<b key="2" className="text-red-700">400</b>, <>The upload was empty, had no file in the <C>file</C> field, had no .blm inside the zip, or the zip could not be opened.</>],
            [<b key="3" className="text-red-700">401</b>, 'The key is not valid, or the feed has been switched off or replaced with a new address.'],
            [<b key="4" className="text-red-700">413</b>, 'Over 90 MB.'],
            [<b key="5" className="text-red-700">422</b>, 'The file is not a readable BLM, or has no properties.'],
            [<b key="6" className="text-red-700">500</b>, 'We could not save it. Try again. A file with more than 3,000 properties is also refused.'],
          ]} />
          <Pre>{`{ "ok": true, "created": 12, "updated": 31, "withdrawn": 2, "images": 184,
  "notes": ["1 property could not be placed on the map (postcode not recognised)."] }`}</Pre>

          <H2 id="check" lead="Find the problems before you send anything. Nothing is saved or published, and no key is needed.">Check your file</H2>
          <FeedChecker />
          <p className="mt-3 text-sm text-slate-600">Software teams can do the same from code. Send the file to the check address and read the JSON report. Up to 20 checks an hour, files up to 25 MB.</p>
          <Pre>{`curl -X POST --data-binary @properties.blm \\
  https://homeverb.co.uk/api/feed-check`}</Pre>
          <p className="text-sm text-slate-600">The report lists <C>properties</C>, <C>sales</C>, <C>lettings</C>, <C>statuses</C>, <C>photos</C>, <C>fieldsRead</C>, <C>fieldsIgnored</C> and <C>issues</C>. Each issue has a <C>level</C> (error, warning or info), a <C>text</C>, and often a <C>fix</C> and some <C>examples</C>. <C>ok</C> is false when there is at least one error.</p>

          <H2 id="sample" lead="Four example rows: a house for sale, a flat to let, an under offer house, and an unpublished row.">Test with a sample file</H2>
          <a href="/sample-feed.blm" download className="inline-block rounded-[3px] bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white">Download sample-feed.blm</a>
          <p className="mt-3 border border-slate-200 bg-white p-4 text-sm text-slate-700"><b className="text-slate-900">Send the sample before you send your real file, and only while your agency is awaiting approval.</b> The sample rows are marked as test listings. Your next real upload takes them off, because they are not in it.</p>

          <H2 id="trouble">Troubleshooting</H2>
          <dl className="space-y-4 text-slate-600">
            {[
              ['The upload worked but nothing shows on Homeverb', 'Your agency may still be awaiting approval. Listings stay private until it is approved.'],
              ['A property is missing from the map', <>The postcode was not recognised. Check <C>POSTCODE1</C> and <C>POSTCODE2</C> are a full, valid postcode.</>],
              ['Photos are missing', 'Web addresses must be reachable. For zip photos, the file names in the .blm must match the files in the zip. The reply says how many were not found.'],
              ['We now get 401', 'Someone at the agency made a new feed address. Ask them for the current one from Property feed.'],
              ['A property disappeared', 'It was missing from the latest file, or was marked unpublished or hidden. Send the full file each time.'],
            ].map(([q, a], i) => <div key={i}><dt className="font-semibold text-slate-900">{q}</dt><dd className="mt-0.5">{a}</dd></div>)}
          </dl>

          <H2 id="help">Ask for help</H2>
          <p className="border border-slate-200 bg-white p-4 text-sm text-slate-700">Use the <b>Help and support</b> button at the bottom right. The assistant answers from this guide. If it cannot answer, you can send your question to the Homeverb team from the same panel. Homeverb reads the Rightmove-format BLM and has not been certified by any software supplier. If your supplier needs something different, tell us what.</p>
        </main>
      </div>
      <PublicFooter />
      <SupportChat audience="visitors" />
    </div>
  );
}
