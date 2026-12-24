import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  tone?: 'burgundy' | 'emerald' | 'amber' | 'neutral';
}

const TONE_MAP = {
  burgundy: 'bg-brand-cream text-brand-burgundy',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  neutral: 'bg-neutral-100 text-neutral-700',
};

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'burgundy',
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-neutral-500">{label}</p>
          <p className="mt-1.5 font-sans text-2xl font-bold text-brand-ink tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${TONE_MAP[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {subtext && <p className="mt-2 text-xs text-neutral-500">{subtext}</p>}
    </div>
  );
}
