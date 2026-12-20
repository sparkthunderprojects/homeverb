import { cn } from '@/lib/utils';

const statusConfig: Record<string, { label: string; className: string }> = {
  available: {
    label: 'Available',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  under_offer: {
    label: 'Under Offer',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  sold: {
    label: 'Sold',
    className: 'bg-slate-200 text-slate-700 border-slate-300',
  },
  let: {
    label: 'Let',
    className: 'bg-slate-200 text-slate-700 border-slate-300',
  },
  withdrawn: {
    label: 'Withdrawn',
    className: 'bg-red-100 text-red-800 border-red-200',
  },
};

export function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || {
    label: status,
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        config.className,
      )}
    >
      {config.label}
    </span>
  );
}
