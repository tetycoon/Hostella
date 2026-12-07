import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Pagination({ page, totalPages, totalElements, size, onChange }: { page: number; totalPages: number; totalElements: number; size: number; onChange: (p: number) => void }) {
  if (totalElements === 0) return null;
  const from = page * size + 1;
  const to = Math.min(totalElements, (page + 1) * size);
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-muted" aria-label="Pagination">
      <span>{from}–{to} of {totalElements}</span>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" disabled={page === 0} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft /></Button>
        <span className="px-2 tabular-nums">{page + 1} / {totalPages}</span>
        <Button variant="ghost" size="icon-sm" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight /></Button>
      </div>
    </nav>
  );
}
