export const runtime = 'edge';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/legal-page';

export const metadata: Metadata = { title: 'Privacy policy | Homeverb', description: 'What personal information Homeverb collects, why, who sees it and your rights.' };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" intro="This explains what personal information Homeverb collects when you use the site, why we collect it, who we share it with and what rights you have under UK data protection law.">
      <h2>What we collect</h2>
      <ul>
        <li><b>Enquiries.</b> When you contact an agent we collect your name, email address, phone number (if you give one) and your message, and pass them to that agent.</li>
        <li><b>Accounts.</b> If you create an account we collect your email address and password (stored in hashed form by our sign-in provider), an optional name, and the homes you save while signed in.</li>
        <li><b>Saved searches.</b> If you ask for search alerts we keep your email address, the search and how often you want alerts.</li>
        <li><b>Agents and brokers.</b> We keep the business and contact details they give us when they sign up or claim a listing.</li>
        <li><b>Usage counts.</b> When a home is viewed or saved we record that event against the listing, without your name or other identifying details, so agents can see how a listing is performing.</li>
        <li><b>On your device.</b> Saved homes, recently viewed homes, display preferences and any shortlist are kept in your browser&apos;s storage on your device. See our cookies page.</li>
      </ul>
      <h2>Why we use it</h2>
      <p>We use your details to run the service you asked for: passing your enquiry to an agent, keeping your account and saved items, sending alerts you requested, and keeping the site secure. Where you contact an agent, we rely on your request and on our legitimate interest in running a property service. Where we need your consent, we ask for it and you can withdraw it at any time.</p>
      <h2>Who sees it</h2>
      <ul>
        <li><b>The agent you contact</b> receives your enquiry. They then handle your details under their own privacy policy.</li>
        <li><b>Our service providers</b> host and run the site on our behalf: Supabase (database and sign-in) and Cloudflare (hosting and file storage).</li>
        <li><b>Public data services.</b> To show area information we send a postcode or approximate location to postcodes.io, data.police.uk and the Environment Agency. Map tiles are loaded from a map provider, which can see your device&apos;s address as any website would.</li>
      </ul>
      <p>We do not sell your personal information.</p>
      <h2>How long we keep it</h2>
      <p>We keep enquiries and account details for as long as needed to run the service and meet legal obligations. You can ask us to delete your account data at any time.</p>
      <h2>Your rights</h2>
      <p>You can ask to see the personal information we hold about you, correct it, delete it, restrict or object to how we use it, and receive a copy in a portable format. You can also complain to the Information Commissioner&apos;s Office at ico.org.uk.</p>
      <h2>Changes</h2>
      <p>If we change how we use personal information we will update this page and the date at the top.</p>
    </LegalPage>
  );
}
