export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Contact } from '@/components/layout/legal-page';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Privacy policy | Homeverb',
  description: 'What personal information Homeverb collects, why, who sees it, how long we keep it and your rights under UK data protection law.',
  alternates: { canonical: '/privacy' },
};

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="This explains what personal information Homeverb collects when you use the site, why we collect it, who we share it with, how long we keep it and what rights you have under UK data protection law. We use plain language on purpose. If anything is unclear, ask us."
    >
      <h2>Who we are</h2>
      <p>
        The website homeverb.co.uk, and its agent and broker areas, is run by <b>{LEGAL.name}</b>{LEGAL.companyNumber ? ` (company number ${LEGAL.companyNumber})` : ''}{LEGAL.address ? `, ${LEGAL.address}` : ''}. We are the &ldquo;controller&rdquo; of your personal information, which means we decide how and why it is used.
        {LEGAL.icoNumber ? ` We are registered with the Information Commissioner's Office under registration number ${LEGAL.icoNumber}.` : ''} You can contact us about anything in this policy at <Contact subject="Privacy" />.
      </p>
      <p>Homeverb is a property search service. We are not an estate agent, letting agent or mortgage adviser. When you contact an agent or broker through the site, they become a separate controller of the details you send them (see &ldquo;Who sees your information&rdquo;).</p>

      <h2>What we collect and why</h2>
      <p>We only collect what we need for each thing you ask us to do. The lawful basis is the legal reason we are allowed to use the information.</p>
      <table>
        <thead>
          <tr><th>What you do</th><th>What we collect</th><th>Why</th><th>Lawful basis</th></tr>
        </thead>
        <tbody>
          <tr><td>Browse and search homes</td><td>Your search words, filters and map area, sent to our servers to show results. Your device&apos;s IP address reaches our hosting provider when your browser connects.</td><td>To show results and keep the site secure and working.</td><td>Legitimate interests (running and securing the site).</td></tr>
          <tr><td>Send an enquiry to an agent</td><td>Name, email, phone number (optional), your message and which home it is about.</td><td>To pass your enquiry to that agent and let them reply.</td><td>Contract (you asked us to) and legitimate interests.</td></tr>
          <tr><td>Request a viewing, make an offer, request a valuation</td><td>Name, email, phone, the date or amount you give, address for a valuation, and any message.</td><td>To pass the request to the agent.</td><td>Contract and legitimate interests.</td></tr>
          <tr><td>Ask a mortgage broker for contact</td><td>Name, email, phone, message, and a scrambled form of your IP address.</td><td>To pass your request to the broker and to stop spam.</td><td>Contract; legitimate interests (preventing abuse).</td></tr>
          <tr><td>Create an account</td><td>Email address, password (stored by our sign-in provider only in scrambled form), optional name, homes you save while signed in.</td><td>To run your account and keep your saved items.</td><td>Contract.</td></tr>
          <tr><td>Save a search for alerts</td><td>Email address, the search, how often you want alerts, an unsubscribe token.</td><td>To email you new homes matching your search. Every email has a one-click stop link.</td><td>Contract (you asked for the alerts).</td></tr>
          <tr><td>Ask a question about a home</td><td>The question you type, the answer given, the home, and a scrambled form of your IP address.</td><td>To answer you, to limit how many questions one person can ask, and to improve the feature.</td><td>Legitimate interests.</td></tr>
          <tr><td>Review an agent</td><td>The name you give and your review.</td><td>To publish your review of that agent.</td><td>Contract; legitimate interests.</td></tr>
          <tr><td>Agents and brokers sign up</td><td>Business and contact details, names and work emails of team members, listing data and feed logs.</td><td>To run their account and show their listings and profile.</td><td>Contract.</td></tr>
          <tr><td>Ask to manage a school&apos;s page</td><td>Your account email, your role if you tell us, the school, and the text, links, contact details and images you add.</td><td>To check your request, run the page and show approved content.</td><td>Contract; legitimate interests.</td></tr>
          <tr><td>Contact us or complain</td><td>Whatever you send us.</td><td>To reply and keep a record.</td><td>Legitimate interests; legal obligation.</td></tr>
          <tr><td>View or save a home</td><td>A count against the listing. No name, email or other identifier.</td><td>So agents can see how a listing performs.</td><td>Not personal information as recorded.</td></tr>
        </tbody>
      </table>
      <p>We do not collect &ldquo;special category&rdquo; information (such as health or ethnicity) on purpose. Please do not put it in free-text boxes such as enquiries or questions about a home. We do not use your information for advertising or to build a profile about you, and we do not make decisions about you by automated means that have legal or similarly significant effects.</p>

      <h2>Who sees your information</h2>
      <ul>
        <li><b>The agent or broker you contact.</b> They receive what you send and become a separate controller of it. They must handle it under their own privacy policy and the law. Contact them directly to exercise your rights over what they hold.</li>
        <li><b>Our service providers (processors).</b> They only act on our instructions:
          <ul>
            <li>Supabase: our database and sign-in service.</li>
            <li>Cloudflare: hosting, delivery, image storage, security, and the AI service that answers questions about a home.</li>
            <li>Resend: sending alert and account emails.</li>
          </ul>
        </li>
        <li><b>Map and area-data services that your browser contacts directly.</b> When you open a map or switch on a map layer, your browser contacts OpenStreetMap (map tiles), Esri (satellite map images), postcodes.io (only for a place name, or a postcode newer than Homeverb's own postcode file), data.police.uk (crime), planning.data.gov.uk (flood zones, listed buildings, conservation areas), Environment Agency and Defra map services (road noise, air quality), the CyclOSM map service (cycle routes) and OpenStreetMap-based services (supermarkets). Those services receive your IP address and what you asked for (for example the map area), as they would from any website visit. We do not send them your name or email. See each service&apos;s own privacy information.</li>
        <li><b>Reed.</b> The job lists on the site are fetched by our servers from Reed using only a place name, never your details. If you click a job you leave Homeverb for reed.co.uk, which has its own privacy policy.</li>
        <li><b>Advisers and authorities.</b> Our professional advisers, and the police or other authorities where the law requires it or to protect people from harm.</li>
        <li><b>If our business changes,</b> a buyer or successor, who would have to keep honouring this policy.</li>
      </ul>
      <p>We do not sell your personal information and we do not pass it to advertisers or data brokers.</p>

      <h2>Sending information outside the UK</h2>
      <p>Some of our providers are based in, or run systems in, other countries (for example the United States). Where your information goes outside the UK we make sure there is a legal safeguard in place, such as UK adequacy regulations or the UK-approved contract terms our providers offer. Contact us if you would like details of the safeguards for a particular provider.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li><b>Enquiries, viewing requests, offers, valuation requests and broker requests:</b> deleted 24 months after they were sent.</li>
        <li><b>Scrambled IP addresses</b> on questions about a home and broker requests: removed after 30 days.</li>
        <li><b>Accounts and saved items:</b> until you delete your account or ask us to. We then delete them within 30 days, except where the law requires us to keep something.</li>
        <li><b>Saved searches:</b> until you press the stop link in an alert email or ask us to delete them.</li>
        <li><b>School page managers:</b> while the school page is managed through your account, then deleted when you or the school ask us to remove access. Approved content stays on the school&apos;s page until the school or we remove it.</li>
        <li><b>Agent and broker accounts:</b> while the account is open, then up to 6 years where needed for legal or accounting reasons, then deleted.</li>
        <li><b>Complaints and data requests:</b> 6 years after we close them.</li>
        <li><b>Server and security logs kept by our hosting provider:</b> for the short period they keep them under their own terms.</li>
      </ul>

      <h2>Your rights</h2>
      <p>Under UK data protection law you can ask us to:</p>
      <ul>
        <li>tell you what personal information we hold about you and give you a copy;</li>
        <li>correct anything that is wrong;</li>
        <li>delete your information (in many cases);</li>
        <li>restrict how we use it, or object to our use of it where we rely on legitimate interests;</li>
        <li>give you your information in a portable format where we hold it because of a contract with you; and</li>
        <li>stop using it where you gave your consent, which you can withdraw at any time.</li>
      </ul>
      <p>To use any of these, email <Contact subject="Data request" /> or see <Link href="/complaints">Complaints and data requests</Link>. We reply within one month. We may need to check who you are first, and we do not charge unless a request is clearly unfounded or excessive. Signed-in users can also delete saved items from their account.</p>

      <h2>Complaints</h2>
      <p>If you are unhappy with how we have used your information, tell us first through <Link href="/complaints">our complaints process</Link>. We will acknowledge your complaint within 30 days and keep you updated. You also have the right to complain to the Information Commissioner&apos;s Office at <a href="https://ico.org.uk/make-a-complaint/" rel="noopener noreferrer">ico.org.uk/make-a-complaint</a> or on 0303 123 1113, whether or not you have complained to us first.</p>

      <h2>Security</h2>
      <p>We use encrypted connections, restrict who can access personal information, and store passwords only in scrambled form. No system is perfectly secure. If a breach puts your rights at serious risk we will tell you and the regulator as the law requires.</p>

      <h2>Children</h2>
      <p>Homeverb is for adults who can enter into a property transaction. It is not aimed at children, and we do not knowingly collect their information. If you think a child has given us personal information, contact us and we will delete it.</p>

      <h2>Cookies and device storage</h2>
      <p>Our <Link href="/cookies">cookies page</Link> lists exactly what the site stores on your device. We use Google Analytics for visitor statistics only, and you can opt out on that page at any time.</p>

      <h2>Changes to this policy</h2>
      <p>We will update this page when we change how we use personal information, and change the date at the top. If a change is significant we will tell signed-in users and people who receive our alerts.</p>
    </LegalPage>
  );
}
