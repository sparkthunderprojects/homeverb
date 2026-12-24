export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Contact } from '@/components/layout/legal-page';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Terms of use | Homeverb',
  description: 'The terms for using the Homeverb website, tools and accounts.',
  alternates: { canonical: '/terms' },
};

export default function Terms() {
  return (
    <LegalPage
      title="Terms of use"
      intro="These terms apply when you use homeverb.co.uk and the tools on it. By using the site you agree to them. If you do not agree, please do not use the site. Estate agents, letting agents and mortgage brokers who list or advertise on Homeverb also agree to our terms for professionals."
    >
      <h2>1. Who we are and what Homeverb is</h2>
      <p>Homeverb is run by {LEGAL.name}{LEGAL.companyNumber ? ` (company number ${LEGAL.companyNumber})` : ''}{LEGAL.address ? `, ${LEGAL.address}` : ''}. Homeverb helps you search for homes to buy or rent, find estate agents and mortgage brokers, and understand house prices and local areas.</p>
      <p><b>We are not an estate agent, letting agent, mortgage broker, financial adviser, surveyor or valuer.</b> We do not own, sell or let the homes shown, and we are not a party to any sale, tenancy or mortgage that results from using the site. Nothing on Homeverb is financial, legal, tax or surveying advice.</p>

      <h2>2. Listings</h2>
      <ul>
        <li>Listings are supplied by the agents and landlords who advertise them. They are responsible for the content, including price, description, photos, tenure, fees and availability.</li>
        <li>Homes can be sold, let or withdrawn at any time, and details can change. A listing being on Homeverb does not mean the home is still available.</li>
        <li>Check everything with the agent. Arrange your own survey, legal and financial checks before you commit to buy or rent. Ask the agent for the material information about a home that you need to decide.</li>
        <li>While Homeverb is launching, some listings come from demonstration agencies (their name says &ldquo;Demo&rdquo; or &ldquo;sample&rdquo;) and are used only to show how Homeverb works. They are not real homes for sale or to let, so do not contact the agency about them as if they were.</li>
      </ul>

      <h2>3. Tools, estimates and area information</h2>
      <p>Calculators, price checks, the home value tool, area information and the answers to questions about a home are illustrations built from public data and simple assumptions. They are not valuations, mortgage offers, surveys or advice, and they can be wrong or out of date. The &ldquo;Ask about this home&rdquo; feature uses only the listing details and the agent&apos;s description, and it can make mistakes. Do not rely on any of these for a decision without checking with a qualified professional.</p>
      <p>Map layers (such as crime, flood zones, noise, air quality, schools, stations, health services, listed buildings, conservation areas and jobs) show information from third-party sources and are approximate. The absence of something on the map does not mean it does not exist. For example, a conservation area appears only where the council has published its boundary, and flood zones on the map do not cover every kind of flood risk. Always check official sources for the specific property. School information is not a statement about school places or catchment areas. Job lists come from Reed and we do not check or endorse any job or employer.</p>

      <h2>4. Your account</h2>
      <ul>
        <li>You must be 18 or over, and give accurate details.</li>
        <li>Keep your sign-in details safe. You are responsible for what happens under your account. Tell us at once if you think someone else has used it.</li>
        <li>You can delete your account at any time. We can suspend or close an account that breaks these terms, or if we reasonably think it is being misused.</li>
      </ul>

      <h2>5. Using the site properly</h2>
      <p>You agree not to:</p>
      <ul>
        <li>break the law, infringe anyone&apos;s rights or send anything harmful, defamatory, discriminatory, threatening, misleading or abusive;</li>
        <li>send spam or enquiries you do not mean, or use agents&apos; details for marketing they did not ask for;</li>
        <li>copy, scrape, harvest or bulk-download the site, its listings, photos, prices or directory (apart from normal use, and the public data we credit on our data sources page, which you can get from its original publishers);</li>
        <li>try to get into parts of the site, systems or other people&apos;s accounts you are not allowed to access, probe for weaknesses, overload the site, or interfere with how it works;</li>
        <li>use bots or automated tools to create accounts, send enquiries or post reviews;</li>
        <li>pretend to be someone else, or give false details; or</li>
        <li>use Homeverb to train or build a competing property database or search service.</li>
      </ul>
      <p>We may remove content, block access or report conduct to the authorities if we think you have broken these rules.</p>

      <h2>6. Reviews and things you post</h2>
      <p>If you post a review or other content, you confirm it is honest, based on your own experience, and not defamatory or unlawful. You keep ownership of it and give us a free, non-exclusive licence to show it on Homeverb and its related pages for as long as it is up. We may moderate, edit for clarity, or remove content that breaks these terms or our complaints process. Agents may not post or ask others to post fake reviews, or pay for or write reviews without disclosing it.</p>

      <h2>7. Our content and intellectual property</h2>
      <p>The Homeverb name, logo, design, software and the way the site selects and presents information belong to us or our licensors. You may view the site and print or share individual pages for personal, non-commercial use. Listing photos and descriptions belong to the agents and others who supplied them. Public data on the site belongs to its publishers and is used under the licences on our <Link href="/data-sources">data sources page</Link>.</p>

      <h2>8. Links to other sites</h2>
      <p>The site links to other websites, including agents&apos; own sites and Reed. We do not control them and are not responsible for their content, privacy practices or services. Following a link is at your own risk.</p>

      <h2>9. Availability</h2>
      <p>We work to keep Homeverb available and accurate, but we cannot promise it will always be free from faults, interruptions or errors. We may change, suspend or stop any part of the site. We may update these terms and will change the date at the top. By continuing to use the site after a change you accept the updated terms.</p>

      <h2>10. Our responsibility to you</h2>
      <p>Nothing in these terms limits or excludes our liability for death or personal injury caused by our negligence, for fraud or fraudulent misrepresentation, or for anything else the law does not allow us to limit. Your legal rights as a consumer are not affected.</p>
      <p>Subject to that, the site is provided &ldquo;as is&rdquo;. We are not responsible for listings, the actions of agents, brokers, landlords or others, or content on other sites, and we are not liable for decisions you make using the site. We are not liable for loss that was not reasonably foreseeable, or for loss of business, profit or opportunity. Our total liability to you for anything connected with the free parts of the site is limited to £100 where the law allows.</p>

      <h2>11. Complaints and reporting</h2>
      <p>If you have a complaint, want to report a listing or a review, or want something removed, use our <Link href="/complaints">complaints process</Link>. Rules on how we use your personal information are in our <Link href="/privacy">privacy policy</Link> and <Link href="/cookies">cookies page</Link>.</p>

      <h2>12. General</h2>
      <p>These terms, with the pages they link to, are the whole agreement between you and us about using the site. If a part of them is found to be unenforceable, the rest still applies. If we do not enforce a term straight away, we can still do so later. You may not transfer your rights under these terms; we may transfer ours to a successor of the business. Only you and we can enforce these terms.</p>
      <p>These terms are governed by the law of England and Wales. If you are a consumer, you can bring a claim in the courts of England and Wales or, if you live in Scotland or Northern Ireland, in the courts of the part of the UK where you live. If you are a business, the courts of England and Wales have exclusive jurisdiction.</p>

      <h2>13. Contact</h2>
      <p>You can contact us at <Contact subject="Terms" />.</p>
    </LegalPage>
  );
}
