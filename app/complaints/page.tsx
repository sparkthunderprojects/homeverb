export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Contact } from '@/components/layout/legal-page';

export const metadata: Metadata = {
  title: 'Complaints, reports and data requests | Homeverb',
  description: 'How to complain to Homeverb, report a listing or review, ask for content to be removed, or make a request about your personal information.',
  alternates: { canonical: '/complaints' },
};

export default function Complaints() {
  return (
    <LegalPage
      title="Complaints, reports and data requests"
      intro="If something has gone wrong, tell us. This page explains how to reach us, what happens next and where to go if we cannot sort it out."
    >
      <h2>Make a complaint</h2>
      <p>Email <Contact subject="Complaint" /> with your name, how to reach you, what happened and what you would like us to do. Include a link to the page if there is one.</p>
      <ol>
        <li>We will acknowledge your complaint within 5 working days, and in any event within 30 days where it is about how we use personal information.</li>
        <li>We will look into it, ask you for more information if needed, and keep you updated on progress.</li>
        <li>We aim to send you a full answer within 20 working days. If it will take longer we will tell you why and when to expect it.</li>
        <li>If you are not happy with our answer, you can ask for it to be reviewed by someone more senior who was not involved the first time.</li>
      </ol>
      <p>We cannot resolve complaints about how an estate agent, landlord or broker has behaved, or about a home they are marketing. Contact that business directly. If they are a member of a redress scheme such as The Property Ombudsman or the Property Redress Scheme, you can take the complaint there if you are not satisfied. Mortgage brokers are regulated by the Financial Conduct Authority, and complaints about financial services can go to the Financial Ombudsman Service. We will help you find the right agent or broker details if you tell us which listing it is about.</p>

      <h2>Report a listing, review or other content</h2>
      <p>If a listing looks wrong, misleading, discriminatory, fake or breaks the law, or a review is false or abusive, email <Contact subject="Report content" /> with a link and say what is wrong. If you are the owner of a home or a photo that has been used without your permission, tell us and say who you are and which page, and we will review it promptly. We may remove content while we look into it, and we will tell the agent or author. Where we remove content we will say why, unless the law stops us.</p>

      <h2>Personal information requests</h2>
      <p>You can ask us to give you a copy of your personal information, correct it, delete it, restrict or stop our use of it, or send it to you in a portable format. See our <Link href="/privacy">privacy policy</Link> for your rights. Email <Contact subject="Data request" /> and tell us:</p>
      <ul>
        <li>who you are and the email address you used on Homeverb, so we can find your information; and</li>
        <li>what you are asking for.</li>
      </ul>
      <p>We may ask you to prove who you are. We reply within one month, and we will tell you if we need longer for a complex request. To stop alert emails at any time use the link at the bottom of each one.</p>
      <p>If you contacted an agent or broker through Homeverb, they also hold your details as their own controller, so you should send a request to them as well.</p>

      <h2>Complaints about data protection</h2>
      <p>Tell us first if you think we have not handled your personal information properly, through the process above. We will acknowledge it within 30 days and tell you what we are doing about it. You can also complain at any time to the Information Commissioner&apos;s Office: <a href="https://ico.org.uk/make-a-complaint/" rel="noopener noreferrer">ico.org.uk/make-a-complaint</a>, telephone 0303 123 1113.</p>

      <h2>Security problems</h2>
      <p>If you find a weakness in the site, please email <Contact subject="Security" /> with details and give us reasonable time to fix it before you tell anyone. Please do not access other people&apos;s data or disrupt the service while you check. We will not take action against good-faith research that follows these rules.</p>
    </LegalPage>
  );
}
