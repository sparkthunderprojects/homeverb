/** Ask the homeverb-send-sms function to text a visitor. Returns a plain-English result for the screen. */
export async function sendVisitorText(sb: any, viewingId: string, kind: 'late' | 'confirmed' | 'moved' | 'cancelled', minutes?: number): Promise<{ ok: boolean; message: string }> {
  const { data, error } = await sb.functions.invoke('homeverb-send-sms', { body: { viewingId, kind, minutes } });
  if (data?.ok) return { ok: true, message: `Text sent.${typeof data.balance === 'number' ? ` ${data.balance} credits left.` : ''}` };
  let code: string | undefined = data?.error;
  if (!code && error?.context?.json) { try { code = (await error.context.json()).error; } catch { /* ignore */ } }
  const msg: Record<string, string> = {
    not_configured: 'Texting is not switched on yet.',
    no_credits: 'You have no SMS credits left. Buy some under SMS credits.',
    rate_limited: 'Too many texts in the last hour. Please try again shortly.',
    no_phone: 'There is no phone number for this visitor.',
    bad_phone: 'That phone number is not a UK mobile, so a text cannot be sent.',
    send_failed: 'The text did not send, and no credits were used.',
    not_found: 'That viewing could not be found.',
  };
  return { ok: false, message: msg[code || ''] || 'The text did not send. Please try again.' };
}
