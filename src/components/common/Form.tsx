import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/utils/cn';

/** Label + control + error/help text, wired for accessibility. */
export function Field({ id, label, error, hint, required, children, className }: { id: string; label: ReactNode; error?: string; hint?: ReactNode; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>{label}{required && <span className="text-brand-600"> *</span>}</Label>
      {children}
      {error ? <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger-600">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** Spread on inputs: aria attributes for the Field above. */
export const fieldA11y = (id: string, error?: string) => ({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined });

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line py-6 first:pt-0 last:border-0 lg:grid-cols-3">
      <div>
        <h3 className="font-semibold text-navy-900">{title}</h3>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">{children}</div>
    </section>
  );
}
