import { cn } from '@/utils/cn';

/**
 * Text-based approximation of the Hostella wordmark (infinity "oo" with two
 * dots). Replace with the official SVG logo asset when available.
 */
export function Logo({ variant = 'dark', className, compact }: { variant?: 'dark' | 'light'; className?: string; compact?: boolean }) {
  const text = variant === 'light' ? 'text-white' : 'text-navy-900';
  return (
    <span className={cn('inline-flex flex-col leading-none select-none', className)} aria-label="Hostella Living Spaces">
      <span className={cn('flex items-end text-[1.6em] font-extrabold tracking-tight', text)}>
        H
        <svg viewBox="0 0 64 40" className="mx-[0.02em] h-[0.95em] w-[1.5em] -translate-y-[0.02em]" aria-hidden>
          <circle cx="22" cy="6" r="5" fill="#D7195B" />
          <circle cx="42" cy="6" r="5" fill="#D7195B" />
          <path d="M6 27c0-6 5-10 10-10s9 4 16 10c7 6 11 10 16 10s10-4 10-10-5-10-10-10-9 4-16 10c-7 6-11 10-16 10S6 33 6 27z" fill="none" stroke="#D7195B" strokeWidth="6.5" />
        </svg>
        stella
      </span>
      {!compact && <span className="mt-[0.25em] self-end text-[0.42em] font-bold tracking-[0.3em] text-brand-600">LIVING SPACES</span>}
    </span>
  );
}
