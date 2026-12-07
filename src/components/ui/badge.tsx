import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/utils/cn';

export const badgeVariants = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset', {
  variants: {
    tone: {
      neutral: 'bg-navy-50 text-navy-700 ring-navy-100',
      brand: 'bg-brand-50 text-brand-700 ring-brand-100',
      success: 'bg-success-50 text-success-600 ring-success-600/20',
      warning: 'bg-warning-50 text-warning-600 ring-warning-500/30',
      danger: 'bg-danger-50 text-danger-600 ring-danger-600/20',
      info: 'bg-info-50 text-info-600 ring-info-600/20',
      navy: 'bg-navy-900 text-white ring-navy-900',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

export function Badge({ className, tone, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
