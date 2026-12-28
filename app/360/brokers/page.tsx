export const runtime = 'edge';
import type { Metadata } from 'next';
import { ProductPage, type ProductContent } from '@/components/pro/product-page';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Homeverb 360 for mortgage brokers | Homeverb',
  description: 'A checked public profile and enquiries from buyers who choose your firm. For FCA-authorised firms and appointed representatives.',
  alternates: { canonical: `${SITE_URL}/360/brokers` },
};

const content: ProductContent = {
  banner: { src: '/360/banner-mortgage-wide.webp', bg: '#8dd252', ink: '#0b2540', width: 1303, height: 964 },
  kicker: 'Homeverb 360 for mortgage brokers',
  title: 'Be found by buyers who are already searching for a home.',
  lead: 'Buyers choose which broker to contact and agree to share their details with that firm only. Homeverb does not sell or auto-assign leads.',
  who: 'For FCA-authorised firms and their appointed representatives.',
  goals: [
    { title: 'I want buyers searching for a home to find me', text: 'Your firm is listed in the Homeverb mortgage broker directory.' },
    { title: 'I want leads from people who asked', text: 'Everyone in your leads list asked to hear from your firm.' },
    { title: 'I want buyers to trust my firm', text: 'We check your FCA reference number before your profile goes live.' },
  ],
  signup: '/broker/signup',
  login: '/broker/login',
  signupLabel: 'Register your firm',
  features: [
    { title: 'A public firm profile', text: 'Your logo, description, the areas you cover and whether you are whole of market, listed in the Homeverb mortgage broker directory.' },
    { title: 'Checked against the FCA Register', text: 'We check your firm reference number against the FCA Register before your profile goes live, which gives buyers a reason to trust the directory.' },
    { title: 'Leads from people who asked', text: 'Everyone in your leads list asked to hear from your firm and agreed to share their details with you.' },
    { title: 'A pipeline you can follow', text: 'See what needs a reply and where each lead stands, from a new enquiry through to completed.' },
    { title: 'Your advisers', text: 'Add the advisers at your firm so buyers know who they will be speaking to.' },
    { title: 'Reply time on your profile', text: 'Your average reply time is shown on your public profile, so quick replies count in your favour.' },
  ],
  steps: [
    { title: 'Register', text: 'Create an account with your work email.' },
    { title: 'Add your firm', text: 'Enter your firm details and FCA reference number.' },
    { title: 'We check the register', text: 'Your profile is hidden until the check is done.' },
    { title: 'Receive enquiries', text: 'Buyers who choose your firm appear in your leads list.' },
  ],
  note: 'Homeverb is free to join today. We will give at least 30 days\u2019 notice before charging for anything you already use.',
  other: { href: '/360/agents', label: 'Estate agents' },
};

export default function Page() {
  return <ProductPage c={content} />;
}
