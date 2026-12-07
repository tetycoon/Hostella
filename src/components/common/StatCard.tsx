import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/utils/cn';

export function StatCard({ label, value, hint, icon, to, tone = 'default' }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; to?: string; tone?: 'default' | 'brand' | 'navy' }) {
  const body = (
    <div className={cn(
      'group h-full rounded-2xl border p-4 transition-shadow sm:p-5',
      tone === 'navy' ? 'brand-pattern border-navy-800 text-white' : tone === 'brand' ? 'border-brand-100 bg-brand-50' : 'border-line bg-white shadow-card',
      to && 'hover:shadow-pop',
    )}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-xs font-semibold tracking-wide uppercase', tone === 'navy' ? 'text-navy-100' : 'text-muted')}>{label}</p>
        {icon && <span className={cn('flex size-8 items-center justify-center rounded-xl [&_svg]:size-4', tone === 'navy' ? 'bg-white/10 text-brand-400' : 'bg-brand-50 text-brand-600')}>{icon}</span>}
      </div>
      <p className={cn('mt-2 text-2xl font-bold tracking-tight', tone === 'navy' ? 'text-white' : 'text-navy-900')}>{value}</p>
      {hint && <p className={cn('mt-1 text-xs', tone === 'navy' ? 'text-navy-100' : 'text-muted')}>{hint}</p>}
    </div>
  );
  return to ? <Link to={to} className="block h-full">{body}</Link> : body;
}
