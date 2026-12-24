export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Contact } from '@/components/layout/legal-page';

export const metadata: Metadata = {
  title: 'Accessibility statement | Homeverb',
  description: 'How accessible Homeverb is, what we are working on and how to tell us about a problem.',
  alternates: { canonical: '/accessibility' },
};

export default function Accessibility() {
  return (
    <LegalPage
      title="Accessibility statement"
      intro="We want everyone to be able to search for a home on Homeverb, including disabled people and people using assistive technology. This page says where we are and what we are doing about it."
    >
      <h2>Where we are</h2>
      <p>We build Homeverb to follow the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA, using standard page structure, text alternatives for images, keyboard operation and sufficient colour contrast. We have not yet had the whole site independently audited, so we cannot say it fully meets the standard. We test as we build and will publish the results when we have an audit.</p>

      <h2>Known limitations</h2>
      <ul>
        <li><b>Maps.</b> Interactive maps, including drawing a search area, measuring and the map layers, are mainly designed for mouse and touch. The same searches can be done using the search bar and filters, which work with a keyboard and screen reader, and every home on the map also appears in the results list.</li>
        <li><b>Listing photos and documents.</b> Photos, floorplans and PDF brochures are supplied by agents and may not have descriptions or be fully accessible. Ask the agent for another format.</li>
        <li><b>Third-party content.</b> Some content, such as map tiles and job listings, comes from other services that we do not control.</li>
        <li><b>Charts.</b> Some price charts show their figures only visually. We are adding tables alongside them.</li>
      </ul>

      <h2>Tell us about a problem</h2>
      <p>If you cannot use part of Homeverb, need information in another format, or want to give us feedback, email <Contact subject="Accessibility" /> and tell us the page address, what you were trying to do and any assistive technology you use. We will reply within 5 working days and try to give you what you need, or fix the problem.</p>
      <p>If you are not happy with our reply, you can complain through our <Link href="/complaints">complaints process</Link>. In Great Britain you can also contact the Equality Advisory and Support Service (EASS) at <a href="https://www.equalityadvisoryservice.com" rel="noopener noreferrer">equalityadvisoryservice.com</a>. In Northern Ireland, contact the Equality Commission for Northern Ireland.</p>

      <h2>Keeping this up to date</h2>
      <p>We review this statement when we make significant changes to the site, and at least once a year.</p>
    </LegalPage>
  );
}
