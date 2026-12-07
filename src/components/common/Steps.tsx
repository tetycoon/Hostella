import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';

/** Wizard progress indicator. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <nav aria-label="Booking progress">
      <p className="mb-2 text-sm text-muted sm:hidden">Step {current + 1} of {steps.length}: <b className="text-navy-900">{steps[current]}</b></p>
      <div className="h-1.5 overflow-hidden rounded-full bg-navy-100 sm:hidden"><div className="h-full bg-brand-600 transition-all" style={{ width: `${((current + 1) / steps.length) * 100}%` }} /></div>
      <ol className="hidden gap-2 sm:flex">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col gap-2" aria-current={i === current ? 'step' : undefined}>
            <span className={cn('h-1.5 rounded-full', i <= current ? 'bg-brand-600' : 'bg-navy-100')} />
            <span className={cn('flex items-center gap-1.5 text-xs font-semibold', i === current ? 'text-navy-900' : i < current ? 'text-brand-700' : 'text-muted')}>
              {i < current ? <Check className="size-3.5" /> : <span className="tabular-nums">{i + 1}.</span>}{s}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
