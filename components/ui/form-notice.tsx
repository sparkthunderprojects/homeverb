import Link from 'next/link';

type Kind = 'enquiry' | 'alert' | 'review' | 'ask' | 'signup' | 'pro' | 'lead' | 'school';

const L = 'font-semibold underline underline-offset-2 hover:text-slate-900';

/** One short sentence at the point where someone gives us their details, linking to the policy that covers it. */
export function FormNotice({ kind, className = '' }: { kind: Kind; className?: string }) {
  const privacy = <Link href="/privacy" className={L}>Privacy policy</Link>;
  const terms = <Link href="/terms" className={L}>Terms of use</Link>;
  return (
    <p className={`col-span-full text-[11px] leading-snug text-slate-500 ${className}`}>
      {kind === 'enquiry' && <>We pass these details to the agent, who then looks after them too. See our {privacy}. Please don&apos;t include health or other sensitive details.</>}
      {kind === 'lead' && <>See our {privacy} for how your details are used and how long they are kept.</>}
      {kind === 'alert' && <>We&apos;ll email you homes that match until you stop the alert with the link in every email. See our {privacy}.</>}
      {kind === 'review' && <>Your rating, review and the name you give are shown publicly on the agent&apos;s page. See our {privacy} and {terms}.</>}
      {kind === 'ask' && <>Please don&apos;t include personal details. Questions are answered by an AI from the listing details and can be wrong. They are kept without your name. See our {privacy}.</>}
      {kind === 'signup' && <>By creating an account you agree to our {terms} and {privacy}.</>}
      {kind === 'school' && <>By requesting a school page you agree to our <Link href="/terms/schools" className={L}>Terms for schools</Link>, {terms} and {privacy}.</>}
      {kind === 'pro' && <>By continuing you agree to our <Link href="/terms/professionals" className={L}>Terms for agents and brokers</Link>, {terms} and {privacy}.</>}
    </p>
  );
}
