import { Building2, Star } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils/cn';

/** Property image with a branded fallback when the URL fails. */
export function PropertyImage({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={cn('brand-pattern flex items-center justify-center text-white/60', className)} role="img" aria-label={alt}>
        <Building2 className="size-10" />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={cn('object-cover', className)} />;
}

export function StarRating({ value, onChange, size = 'md' }: { value: number; onChange?: (v: number) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="flex items-center gap-0.5" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n)}
          role={onChange ? 'radio' : undefined}
          aria-checked={onChange ? value === n : undefined}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={cn('rounded', onChange && 'cursor-pointer')}
        >
          <Star className={cn(size === 'sm' ? 'size-4' : 'size-6', n <= value ? 'fill-warning-500 text-warning-500' : 'text-navy-100')} />
        </button>
      ))}
    </div>
  );
}

export function KeyValue({ items, cols = 2 }: { items: { label: string; value: React.ReactNode }[]; cols?: 1 | 2 | 3 }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-4', cols === 3 ? 'sm:grid-cols-3' : cols === 2 ? 'sm:grid-cols-2' : '')}>
      {items.map((i) => (
        <div key={i.label} className="min-w-0">
          <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{i.label}</dt>
          <dd className="mt-0.5 text-sm break-words text-ink">{i.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
