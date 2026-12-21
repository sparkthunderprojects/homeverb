export const runtime = 'edge';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/legal-page';

export const metadata: Metadata = { title: 'Terms of use | Homeverb', description: 'The terms for using the Homeverb website and tools.' };

export default function Terms() {
  return (
    <LegalPage title="Terms of use" intro="By using Homeverb you agree to these terms. If you don't agree, please don't use the site.">
      <h2>What Homeverb is</h2>
      <p>Homeverb helps you search for homes, find estate agents and understand house prices. We are not an estate agent, mortgage adviser or valuer, and nothing on the site is advice.</p>
      <h2>Listings</h2>
      <p>Listings are supplied by agents, who are responsible for their accuracy. Details, prices and availability can change. Check everything with the agent, and carry out your own checks and surveys before you commit to a purchase or tenancy. Some listings are sample data while the site is in development and are labelled as such.</p>
      <h2>Tools and estimates</h2>
      <p>The calculators, price checks, home value tool and area information are illustrations based on public data and simple assumptions. They are not valuations, mortgage offers or financial advice, and may be wrong. Don&apos;t rely on them for a decision involving money without taking professional advice.</p>
      <h2>Data we use</h2>
      <p>Sold prices and the UK House Price Index contain HM Land Registry data © Crown copyright and database right, licensed under the Open Government Licence v3.0. Crime data comes from data.police.uk and flood data from the Environment Agency, also under the Open Government Licence.</p>
      <h2>Using the site</h2>
      <ul>
        <li>Give accurate details in enquiries and keep your sign-in details safe.</li>
        <li>Don&apos;t misuse the site, attempt to break into it, scrape it in bulk or send spam through it.</li>
        <li>Agents must only list homes they are instructed to market, and keep details accurate and up to date.</li>
      </ul>
      <h2>Our responsibility</h2>
      <p>We work to keep the site available and accurate but provide it &ldquo;as is&rdquo;. We are not responsible for the content of listings or other websites we link to, or for decisions you make using the site. Nothing in these terms limits liability that cannot lawfully be limited, including for death or personal injury caused by negligence, or for fraud.</p>
      <h2>Changes and law</h2>
      <p>We may update these terms and will change the date above when we do. These terms are governed by the law of England and Wales, and the courts of England and Wales will have jurisdiction, although if you live elsewhere in the UK you may also have the right to bring a claim in your local courts.</p>
    </LegalPage>
  );
}
