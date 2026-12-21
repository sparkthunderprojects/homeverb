'use client';
import { Printer } from 'lucide-react';
export function PrintButton({ label = 'Print or save as PDF' }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3.5 py-2 text-sm font-semibold text-white hover:opacity-90 print:hidden">
      <Printer className="h-4 w-4" /> {label}
    </button>
  );
}
