export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/layout/legal-page';
import { AnalyticsOptOut } from '@/components/analytics/analytics-optout';

export const metadata: Metadata = {
  title: 'Cookies and device storage | Homeverb',
  description: 'Exactly what Homeverb stores on your device and why. No advertising cookies and no tracking. Visitor statistics only, with a simple opt-out.',
  alternates: { canonical: '/cookies' },
};

export default function Cookies() {
  return (
    <LegalPage
      title="Cookies and device storage"
      intro="Homeverb stores a small amount of information on your device so the site works and remembers your choices. We do not use advertising cookies, tracking pixels or social media trackers. We do use Google Analytics to count visitors, and you can opt out below. Everything else below is either strictly necessary or a choice you made, so we do not show a cookie banner."
    >
      <h2>What we store</h2>
      <table>
        <thead>
          <tr><th>Name</th><th>Type</th><th>What it does</th><th>How long</th></tr>
        </thead>
        <tbody>
          <tr><td>Sign-in cookie (starts with &ldquo;sb-&rdquo; and ends &ldquo;auth-token&rdquo;)</td><td>Cookie, strictly necessary</td><td>Keeps you signed in as a buyer, agent, broker or administrator. Only set if you sign in.</td><td>Until you sign out, and no longer than about 400 days.</td></tr>
          <tr><td>hv_saved, hv_recent</td><td>Local storage, functional</td><td>Homes you saved and recently viewed on this device.</td><td>Until you clear them or clear site data.</td></tr>
          <tr><td>homeverb_compare_ids, hv_shortlists, hv_shortlist_active, hv_name</td><td>Local storage, functional</td><td>Homes you chose to compare or shortlist on this device, and the name you gave a shortlist.</td><td>Until you clear them.</td></tr>
          <tr><td>hv_budget, hv-buyer-profile, hv_checklist</td><td>Local storage, functional</td><td>Your budget, the buyer details you chose to remember, and your ticks on the buying checklist, so you do not have to enter them again. These stay on your device and are not sent to us unless you send an enquiry.</td><td>Until you clear them.</td></tr>
          <tr><td>hv_price_mode, hv_agent_theme</td><td>Local storage, appearance</td><td>Your choice to show prices per month, and light or dark view in the agent area.</td><td>Until you clear them.</td></tr>
          <tr><td>Google Analytics cookies (for example &ldquo;_ga&rdquo;)</td><td>Cookie, statistics</td><td>Set by Google Analytics to count visits and see which pages are used, so we can improve the site. Used for statistics only. Not set if you opt out.</td><td>Up to 2 years.</td></tr>
          <tr><td>hv_analytics_optout</td><td>Local storage, your choice</td><td>Remembers that you opted out of analytics on this device.</td><td>Until you clear it.</td></tr>
          <tr><td>View markers</td><td>Session storage, functional</td><td>Notes that you have already viewed a listing in this tab so that refreshing the page does not count as a second view.</td><td>Until you close the tab.</td></tr>
        </tbody>
      </table>
      <p>Our hosting provider, Cloudflare, may also set short-lived security cookies to protect the site from attacks and bots. These are strictly necessary for security.</p>

      <h2>Visitor statistics (Google Analytics)</h2>
      <p>We use Google Analytics to count how many people visit Homeverb and which pages they use, so we can improve the site. We use it for statistics only. We have switched off Google&rsquo;s advertising and audience features and we do not use it to identify you or to show you adverts. Google provides the tool and processes this data for us.</p>
      <p>You can opt out at any time. The choice is saved on this device and applies straight away.</p>
      <AnalyticsOptOut />

      <h2>What we do not do</h2>
      <ul>
        <li>We do not use advertising or retargeting cookies.</li>
        <li>We do not use Meta Pixel or similar advertising tools, and we do not follow you across other websites.</li>
        <li>We do not build a profile of you from your browsing. The only usage figures we keep are counts against a listing (for example how many times it was viewed or saved), with nothing that identifies you.</li>
      </ul>

      <h2>Why there is no banner</h2>
      <p>UK law requires your consent before a website stores or reads information on your device, with exceptions for what is strictly necessary to provide the service you asked for. Recent changes to the law also allow low-risk storage for appearance preferences and purely statistical use without consent, as long as we tell you and you can opt out easily. That is how we use Google Analytics, and why you can opt out above. Everything else in the table is in one of those groups or is information you chose to save yourself. If we ever add anything that needs your consent, such as advertising or social media tools, we will ask first and update this page.</p>

      <h2>Other websites your browser contacts</h2>
      <p>Pages that show maps, area information or jobs make your browser contact other services directly, such as OpenStreetMap for map tiles. These requests send your IP address to the service, as with any web request, and some services may set their own cookies. We do not control them. See our <Link href="/privacy">privacy policy</Link> for the list and <Link href="/data-sources">Data sources and licences</Link> for who provides what.</p>

      <h2>Controlling storage</h2>
      <p>You can clear cookies and site data in your browser settings at any time, or block them. If you do, you will be signed out and the homes and choices saved on this device will be removed. Homes you saved while signed in are kept in your account. Blocking the sign-in cookie means you cannot sign in. Everything else on the site still works.</p>
    </LegalPage>
  );
}
