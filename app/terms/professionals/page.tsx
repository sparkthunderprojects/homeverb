export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Contact } from '@/components/layout/legal-page';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Terms for agents and brokers | Homeverb',
  description: 'The agreement for estate agents, letting agents and mortgage brokers who list, claim a profile or receive enquiries through Homeverb.',
  alternates: { canonical: '/terms/professionals' },
};

export default function ProfessionalTerms() {
  return (
    <LegalPage
      title="Terms for agents and brokers"
      intro="These terms apply to estate agents, letting agents, landlords who advertise, and mortgage brokers (&ldquo;you&rdquo;) who claim a profile, list homes, upload a feed or receive enquiries through Homeverb. They add to our general terms of use. By creating or using a professional account you confirm you are authorised to bind the business you name and that you accept them."
    >
      <h2>1. The service</h2>
      <p>We provide tools to show your listings, profile and contact details to people searching on Homeverb, and to receive and manage enquiries, viewing requests, offers and valuation requests. Details of the features, and any charges, are shown when you sign up. Where a feature is free today we may introduce fees later, and we will give you at least 30 days&apos; notice before any fee applies to something you already use.</p>

      <h2>2. Your account</h2>
      <ul>
        <li>Give accurate business details and keep them up to date. We may check that you are who you say you are and may refuse or end a profile claim that we cannot verify.</li>
        <li>You are responsible for everything done under your account, including by your staff. Keep sign-in details secure and remove people who leave.</li>
        <li>One business should not use another business&apos;s profile, and you must not claim a profile for a business you do not represent.</li>
      </ul>

      <h2>3. Your legal and regulatory duties</h2>
      <p>You are responsible for complying with the law that applies to you and your advertising. That includes consumer protection law on unfair and misleading commercial practices, the rules on providing material information about properties, the Estate Agents Act 1979 and related rules where they apply, anti-money-laundering requirements, rules on fees and tenancy-related charges, and any membership of a redress scheme or professional body that the law or your regulator requires. Mortgage brokers must be authorised or appointed as required by the Financial Conduct Authority and must say clearly who they are and what they are authorised to do. You must be able to show us your registration, authorisation or membership if we ask. Homeverb does not check or guarantee your compliance.</p>

      <h2>4. Listings and content</h2>
      <ul>
        <li>List only homes you are instructed to market, with the owner&apos;s or landlord&apos;s permission. Remove or mark a listing sold, let or under offer promptly.</li>
        <li>Everything you publish must be accurate, not misleading, and include the information buyers and renters need to decide. That includes the correct price, tenure, fees and charges, council tax and EPC information where required, and any material features or problems you know about.</li>
        <li>You must own, or have permission to use, all photos, floorplans, text and logos you supply, and you give us a free, non-exclusive licence to display, resize, store and distribute them on Homeverb, in its emails and in its embeds and feeds, for as long as the listing or profile is live and for a reasonable time afterwards to remove cached copies.</li>
        <li>Do not discriminate or use wording that suggests discrimination. Do not post duplicates, fake listings or listings designed to attract enquiries for other properties (&ldquo;bait&rdquo; listings).</li>
        <li>You are the publisher of your content and are responsible for it. We may remove or reject any listing, content or profile that breaks these terms or the law, or that we think is likely to mislead.</li>
      </ul>

      <h2>5. Feeds and integrations</h2>
      <p>If you send listings by file or feed, you are responsible for what it contains and for keeping the secret feed address confidential. We may pause a feed that sends invalid, harmful or excessive data. Do not use the feed to send anything other than your own listings.</p>

      <h2>6. Enquiries and personal data</h2>
      <p>When a person sends an enquiry, viewing request, offer or valuation request to you through Homeverb, we pass their details to you. From that moment <b>you are an independent controller</b> of those details under UK data protection law. We are separately a controller of the copy we hold. You must:</p>
      <ul>
        <li>use the details only to deal with the person&apos;s request, and for other marketing only where the law allows and they have agreed;</li>
        <li>keep them secure, give people your own privacy information, and respond to their rights requests;</li>
        <li>not sell or share them with third parties except as the law or the person&apos;s request requires;</li>
        <li>be registered with the Information Commissioner&apos;s Office if the law requires you to be; and</li>
        <li>tell us promptly if you have a data breach that affects information we passed to you.</li>
      </ul>
      <p>Respond to enquiries in a reasonable time. We show how quickly agents respond on their profiles. Our own use of personal information is described in our <Link href="/privacy">privacy policy</Link>.</p>

      <h2>7. Reviews</h2>
      <p>People may review agents through Homeverb. You must not write, pay for, or pressure anyone to write a false review, offer rewards in exchange for positive reviews without saying so, or threaten reviewers. You may reply to reviews. We may remove reviews that break our rules or the law, but we do not have to remove a review just because you disagree with it. Use the <Link href="/complaints">complaints process</Link> to report one.</p>

      <h2>8. Using Homeverb data</h2>
      <p>Do not copy or scrape Homeverb, resell our data, or use the contact details of people who enquire for anything other than dealing with their request. Homeverb&apos;s sold price and area information is provided for information only and is not a valuation. Do not present it as one.</p>

      <h2>9. Fees</h2>
      <p>If a fee applies, it will be shown to you before you agree to it, and it is stated excluding VAT unless we say otherwise. Fees are not refundable except where the law requires or we say so.</p>

      <h2>10. Ending the agreement</h2>
      <p>You can close your account at any time. We can suspend or close it, or remove content, if you break these terms or the law, if we reasonably think the account is being misused, or if we stop offering the service (we will give reasonable notice where we can). When an account closes your listings are taken down. We keep information that we are required to keep, and records of enquiries as described in our privacy policy.</p>

      <h2>11. Our responsibility</h2>
      <p>We provide the service with reasonable care and skill but do not guarantee that it will be uninterrupted or error-free, that it will produce any number of enquiries or sales, or that people will behave honestly. Nothing in these terms limits liability for death or personal injury caused by negligence, for fraud, or for anything else the law does not allow us to limit. Subject to that, we are not liable for loss of profit, revenue, business, goodwill or opportunity, or for indirect or unforeseeable loss, and our total liability to you in any 12 months is limited to the fees you paid us in that period (or £100 if you paid none).</p>
      <p>You will compensate us for claims and costs brought by third parties arising from content you supply or from your breach of these terms or the law.</p>

      <h2>12. Changes and law</h2>
      <p>We may change these terms, including for legal reasons, and will tell account holders by email or in the dashboard at least 30 days before material changes take effect. If you do not accept a change you can close your account. These terms are governed by the law of England and Wales and the courts of England and Wales have exclusive jurisdiction.</p>

      <h2>13. Contact</h2>
      <p>{LEGAL.name}. Questions about these terms: <Contact subject="Agent terms" />.</p>
    </LegalPage>
  );
}
