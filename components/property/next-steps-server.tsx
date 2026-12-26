import { loadNextSteps } from '@/lib/next-steps';
import { NextStepsList } from '@/components/property/next-steps';

/** Shows nothing when no listed firm is within range, so a listing never gets an empty box. */
export async function NextSteps({ postcode, lat, lng }: { postcode: string | null; lat: number | null; lng: number | null }) {
  let d = null;
  try { d = await loadNextSteps(postcode, lat, lng, 3); } catch { d = null; }
  if (!d || (!d.conveyancers.length && !d.brokers.length)) return null;
  return <NextStepsList out={d.out} conveyancers={d.conveyancers} brokers={d.brokers} />;
}
