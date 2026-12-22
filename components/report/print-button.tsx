'use client';
export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="rounded-lg ag-btn px-3 py-2 text-sm print:hidden">Print or save as PDF</button>;
}
