export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ExternalLink, Globe, MapPin, Phone } from 'lucide-react';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SchoolHomes } from '@/components/property/school-homes';
import { createPublicClient } from '@/lib/supabase/public';
import { NATIONS, SCHOOLS_SNAPSHOT, idFromSlug, inspectionLink, loadNearbySchools, loadSchool, safeUrl, schoolPath, upcomingEvents, type SchoolImage, type SchoolProfile, type SchoolRecord } from '@/lib/schools';

async function load(slug: string) {
  const id = idFromSlug(slug);
  if (!id) return null;
  const s = await loadSchool(id);
  return s ? { id, s } : null;
}

const place = (s: SchoolRecord) => s.ad1?.[s.ad1.length - 1] || s.la || '';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const f = await load(params.slug);
  if (!f) return { title: 'School not found | Homeverb' };
  const { id, s } = f;
  const where = place(s);
  const desc = `${s.n}${where ? `, ${where}` : ''}${s.pc ? ` (${s.pc})` : ''}: ${[s.p, s.t].filter(Boolean).join(', ').toLowerCase() || 'school'}${s.a ? `, ages ${s.a}` : ''}${s.u ? `, ${s.u} pupils` : ''}. Details, inspection reports and homes for sale nearby.`;
  return {
    title: `${s.n}${where ? `, ${where}` : ''} | School details and nearby homes | Homeverb`,
    description: desc.slice(0, 300),
    alternates: { canonical: schoolPath(s.n, id) },
    openGraph: { title: s.n, description: desc.slice(0, 200) },
  };
}

export default async function SchoolPage({ params }: { params: { slug: string } }) {
  const f = await load(params.slug);
  if (!f) notFound();
  const { id, s } = f;
  const canonical = schoolPath(s.n, id);
  if (`/schools/${params.slug}` !== canonical) permanentRedirect(canonical);

  const [nearby, claimed] = await Promise.all([
    loadNearbySchools(s.lat, s.lng, id),
    createPublicClient().from('school_public').select('profile, images').eq('school_id', id).maybeSingle(),
  ]);
  const prof = (claimed.data?.profile || null) as SchoolProfile | null;
  const imgs = ((claimed.data?.images || []) as SchoolImage[]).filter((i) => i.url.startsWith('https://'));
  const logo = imgs.find((i) => i.kind === 'logo');
  const photos = imgs.filter((i) => i.kind === 'photo');
  const events = upcomingEvents(prof?.events);
  const admUrl = safeUrl(prof?.admissions_url);
  const prosUrl = safeUrl(prof?.prospectus_url);
  const hasSchoolContent = !!(prof && (prof.about || prof.clubs || prof.facilities || prof.admissions_email || prof.admissions_phone || admUrl || prosUrl || events.length)) || photos.length > 0;
  const ins = inspectionLink(id);
  const nation = NATIONS[s.k];
  const outward = s.pc.split(/\s+/)[0] || '';
  const yn = (v: 0 | 1 | undefined) => (v === undefined ? null : v ? 'Yes' : 'No');

  const facts: [string, string][] = [];
  const add = (k: string, v: string | number | null | undefined) => {
    if (v !== null && v !== undefined && v !== '' && v !== 0) facts.push([k, String(v)]);
  };
  add('Type', s.t);
  add('Phase', s.p);
  add('Age range', s.a ? `${s.a} years` : '');
  add('Pupils', s.u ? (s.cap ? `${s.u} (capacity ${s.cap})` : s.u) : '');
  add('Boys or girls', s.g ? `${s.g} only` : '');
  add('Religious character', s.r);
  add('Admissions', s.ad === 'Selective' ? 'Selective: pupils are admitted by ability' : s.ad === 'Non-selective' ? 'Non-selective' : '');
  add('Sixth form', yn(s.six));
  add('Nursery classes', yn(s.nur));
  add('Boarding', s.brd === undefined ? null : s.brd ? 'Has boarders' : 'No boarders');
  add('Academy trust', s.tr);
  add('Local authority', s.la);

  const address = [...(s.ad1 || []), s.pc].filter(Boolean).join(', ');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'School',
    name: s.n,
    url: s.w || undefined,
    telephone: s.tel || undefined,
    address: { '@type': 'PostalAddress', streetAddress: s.ad1?.[0], addressLocality: place(s), postalCode: s.pc, addressCountry: 'GB' },
    geo: { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lng },
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">
          <Link href="/" className="hover:underline">Home</Link> / School in {nation.name}
        </p>
        <div className="mt-2 flex items-center gap-4">
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo.url} alt={`${s.n} logo`} className="h-16 w-16 shrink-0 object-contain" />
          )}
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{s.n}</h1>
        </div>
        <p className="mt-1 flex items-start gap-1.5 text-slate-600">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{address}</span>
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_16rem]">
          <section className="border border-slate-200 bg-white p-5" aria-label="School details">
            <h2 className="text-lg font-bold text-slate-900">About this school</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-semibold text-slate-500">{k}</dt>
                  <dd className="text-sm text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Details come from {nation.source}, as at {SCHOOLS_SNAPSHOT}. A detail that is missing was not in that data; it does not mean the school lacks it.
              Check with the school before you rely on anything here.
            </p>
          </section>

          <aside className="space-y-3 border border-slate-200 bg-white p-5" aria-label="Contact and reports">
            <h2 className="text-lg font-bold text-slate-900">Find out more</h2>
            {s.w && (
              <a href={s.w} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline">
                <Globe className="h-4 w-4" aria-hidden /> School website
              </a>
            )}
            {s.tel && (
              <a href={`tel:${s.tel.replace(/\s+/g, '')}`} className="flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline">
                <Phone className="h-4 w-4" aria-hidden /> {s.tel}
              </a>
            )}
            {ins && (
              <a href={ins.href} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-sm font-semibold text-teal-800 hover:underline">
                <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {ins.label}
              </a>
            )}
            {id[0] === 'e' && (
              <a href={`https://get-information-schools.service.gov.uk/Establishments/Establishment/Details/${s.c}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline">
                <ExternalLink className="h-4 w-4" aria-hidden /> Government school record
              </a>
            )}
            {outward && (
              <Link href={`/properties?listing_type=sale&location=${encodeURIComponent(outward)}`} className="flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline">
                <MapPin className="h-4 w-4" aria-hidden /> Homes for sale in {outward}
              </Link>
            )}
          </aside>
        </div>

        {hasSchoolContent && (
          <section className="mt-8 border border-slate-200 bg-white p-5" aria-label="From the school">
            <h2 className="text-lg font-bold text-slate-900">From the school</h2>
            <p className="mt-0.5 text-xs text-slate-500">Written by the school and checked by Homeverb before it was published. The government details above are separate.</p>
            {prof?.about && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-800">{prof.about}</p>}
            {events.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-slate-900">Open days and events</h3>
                <ul className="mt-1 space-y-2 text-sm text-slate-800">
                  {events.map((e, i) => {
                    const link = safeUrl(e.link);
                    return (
                      <li key={i}>
                        <b>{e.title}</b>, {new Date(`${e.date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
                        {e.time ? `, ${e.time}` : ''}
                        {e.note ? <span className="block text-xs text-slate-600">{e.note}</span> : null}
                        {link && <a href={link} target="_blank" rel="noopener noreferrer nofollow" className="block text-xs font-semibold text-teal-800 hover:underline">Book or find out more</a>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {(admUrl || prosUrl || prof?.admissions_email || prof?.admissions_phone) && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-slate-900">Admissions</h3>
                <ul className="mt-1 space-y-1 text-sm text-slate-800">
                  {admUrl && <li><a href={admUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-teal-800 hover:underline">Admissions information</a></li>}
                  {prosUrl && <li><a href={prosUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-teal-800 hover:underline">Prospectus</a></li>}
                  {prof?.admissions_email && <li><a href={`mailto:${prof.admissions_email}`} className="font-semibold text-teal-800 hover:underline">{prof.admissions_email}</a></li>}
                  {prof?.admissions_phone && <li>{prof.admissions_phone}</li>}
                </ul>
              </div>
            )}
            {prof?.clubs && (
              <div className="mt-4"><h3 className="text-sm font-semibold text-slate-900">Clubs and activities</h3><p className="mt-1 whitespace-pre-line text-sm text-slate-800">{prof.clubs}</p></div>
            )}
            {prof?.facilities && (
              <div className="mt-4"><h3 className="text-sm font-semibold text-slate-900">Facilities</h3><p className="mt-1 whitespace-pre-line text-sm text-slate-800">{prof.facilities}</p></div>
            )}
            {photos.length > 0 && (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {photos.map((p) => (
                  <li key={p.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.caption || `${s.n} building`} loading="lazy" className="h-56 w-full object-cover" />
                    {p.caption && <p className="mt-1 text-xs text-slate-600">{p.caption}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {outward && <SchoolHomes outward={outward} title={`Homes for sale in ${outward}`} />}

        {nearby.length > 0 && (
          <section className="mt-8 border border-slate-200 bg-white p-5" aria-label="Other schools nearby">
            <h2 className="text-lg font-bold text-slate-900">Other schools nearby</h2>
            <ul className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {nearby.map((n) => (
                <li key={n.id} className="flex items-start justify-between gap-3 text-sm">
                  <span className="min-w-0">
                    <Link href={schoolPath(n.name, n.id)} className="block truncate font-medium text-teal-800 hover:underline">{n.name}</Link>
                    <span className="block truncate text-xs text-slate-500">{[n.phase, n.type].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="shrink-0 text-xs text-slate-600">{n.miles < 0.1 ? '<0.1' : n.miles.toFixed(1)} mi</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-6 text-xs leading-relaxed text-slate-500">
          Being near a school does not mean a place there. Admissions rules differ by school and area, so check with the school or the council. Homeverb does not show catchment areas.
          Distances are in a straight line.
          {!claimed.data && <> Work at this school? <Link href={`/for-schools/${id}`} className="font-semibold text-teal-800 hover:underline">Manage this page</Link>.</>} See <Link href="/data-sources" className="font-semibold text-teal-800 hover:underline">data sources and licences</Link>.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
