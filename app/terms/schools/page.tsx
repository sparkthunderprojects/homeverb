export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Contact } from '@/components/layout/legal-page';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Terms for schools | Homeverb',
  description: 'The agreement for school staff who ask to manage their school\u2019s page on Homeverb and add a description, events, links and photos.',
  alternates: { canonical: '/terms/schools' },
};

export default function SchoolTerms() {
  return (
    <LegalPage
      title="Terms for schools"
      intro="Homeverb shows a page for each school, built from public government data. These terms apply to school staff (&ldquo;you&rdquo;) who ask to manage a school&apos;s page and add content to it. They add to our general terms of use. By asking to manage a page, you confirm that you work for the school or its governing body and are allowed to act for it."
    >
      <h2>1. The service</h2>
      <p>You can ask to manage your school&apos;s page. If we approve the request, you can add a description, clubs, facilities, open days and events, links to admissions information and a prospectus, an admissions contact, a logo and photos of buildings and grounds. We do not charge for this today. If we ever introduce a fee for something you already use, we will give you at least 30 days&apos; notice and you can stop using it.</p>

      <h2>2. Claiming a page</h2>
      <ul>
        <li>We check every request by hand. An email address on your school&apos;s own website domain is the quickest to check. We may ask for more proof, and we may refuse or end a claim we cannot verify.</li>
        <li>Only people who work for the school or its governing body may manage a page. Do not claim a page for a school you do not represent.</li>
        <li>You are responsible for what is done through your account. Keep your sign-in details secure. Tell us if you leave the school so access can be moved to someone else.</li>
      </ul>

      <h2>3. What you add</h2>
      <ul>
        <li>Everything you add must be accurate, not misleading and up to date. Do not claim results, rankings or inspection judgments that you cannot support, and do not describe a catchment area. Link to your admissions policy or the council&apos;s admissions page instead.</li>
        <li>Do not include names or other personal details of pupils or of staff other than a role-based admissions contact, and no advertising for other businesses or political content.</li>
        <li>You must own, or have permission to use, everything you upload. You give us a free, non-exclusive licence to display, resize, store and distribute it on Homeverb for as long as it is live and for a reasonable time afterwards to remove cached copies.</li>
        <li>You are the publisher of what you add and are responsible for it.</li>
      </ul>

      <h2>4. Photos</h2>
      <ul>
        <li>Photos must show buildings, grounds or other structures only. <b>Do not upload photos of children, or photos in which any child can be recognised.</b> Photos should not show other people who can be identified, or car number plates.</li>
        <li>Each image is checked by us before it appears. Approval is not a guarantee that an image is lawful or that you have the right to use it. If you upload an image that breaks these rules, we may remove it and end your access.</li>
        <li>You can remove an image at any time.</li>
      </ul>

      <h2>5. Our review</h2>
      <p>We review your text, links and images before they are published, and again when you change them. We may reject or remove anything at any time, without a reason where the law allows, and we will usually tell you what to change. We do not edit your words. Our approval does not mean we endorse what you say.</p>

      <h2>6. Government data</h2>
      <p>The facts on a school page that come from government data (such as the type of school, age range, pupil numbers and whether it has a sixth form) are shown as published by the source and are labelled as such. You cannot change them on Homeverb. If one is wrong, tell the body that publishes it, such as the Department for Education, the Scottish Government or the Welsh Government. Tell us too and we will correct it when we next refresh the data.</p>

      <h2>7. Personal data</h2>
      <p>Your account details are used as described in our <Link href="/privacy">privacy policy</Link>. If you add an admissions contact, make sure the person has agreed and that it is a role address where possible. You are responsible for any personal data you put on the page.</p>

      <h2>8. Ending access</h2>
      <p>You can ask us to remove your access or your content at any time. We can suspend or end access, or remove content, if you break these terms or the law, if the school asks us to, or if we reasonably think the page is being misused.</p>

      <h2>9. Our responsibility</h2>
      <p>We provide the service with reasonable care and skill but do not guarantee that it will be uninterrupted or error-free, or that it will bring any number of enquiries or applications. Nothing in these terms limits liability for death or personal injury caused by negligence, for fraud, or for anything else the law does not allow us to limit. Subject to that, we are not liable for loss of profit, revenue, goodwill or opportunity, or for indirect or unforeseeable loss. You will compensate us for claims and costs brought by third parties arising from content you supply or from your breach of these terms or the law.</p>

      <h2>10. Changes and law</h2>
      <p>We may change these terms, including for legal reasons, and will give at least 30 days&apos; notice of material changes by email or in your account. These terms are governed by the law of England and Wales and the courts of England and Wales have exclusive jurisdiction.</p>

      <h2>11. Contact</h2>
      <p>{LEGAL.name}. Questions about these terms: <Contact subject="School terms" />.</p>
    </LegalPage>
  );
}
