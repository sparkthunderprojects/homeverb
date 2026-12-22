'use client';
import { useEffect, useState } from 'react';
import { openStatus, type Hours } from '@/lib/agency-profile';

export function OpenNow({ hours }: { hours: Hours }) {
  const [s, setS] = useState<ReturnType<typeof openStatus>>(null);
  useEffect(() => { setS(openStatus(hours)); }, [hours]);
  if (!s) return null;
  return <p className={`text-sm font-semibold ${s.open ? 'text-emerald-700' : 'text-slate-600'}`}>{s.text}</p>;
}
