export const runtime = 'edge';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/legal-page';

export const metadata: Metadata = { title: 'Cookies and device storage | Homeverb', description: 'What Homeverb stores on your device and why.' };

export default function Cookies() {
  return (
    <LegalPage title="Cookies and device storage" intro="Homeverb stores a small amount of information on your device so the site works. At the time of writing we do not use advertising cookies or third-party analytics cookies.">
      <h2>What we store</h2>
      <ul>
        <li><b>Sign-in cookies.</b> If you sign in as a buyer, agent, broker or admin, a cookie keeps you signed in. It is strictly necessary and is removed when you sign out.</li>
        <li><b>Saved and recent homes.</b> Your saved and recently viewed homes are kept in your browser&apos;s local storage on your device.</li>
        <li><b>Preferences.</b> Choices such as showing prices per month, and the shortlist you create on this device, are kept in local storage.</li>
        <li><b>Short-lived session storage.</b> We note that you have viewed a listing in your current tab so that refreshing the page doesn&apos;t count as another view.</li>
      </ul>
      <h2>Controlling it</h2>
      <p>You can clear cookies and site data in your browser settings at any time. If you do, you will be signed out and your saved homes on this device will be removed. Homes you saved while signed in are kept with your account.</p>
      <h2>Third parties</h2>
      <p>Pages that show maps or area information load content from other services, for example map tiles. Those services may set their own cookies or record your device&apos;s address. See our privacy policy for who they are.</p>
    </LegalPage>
  );
}
