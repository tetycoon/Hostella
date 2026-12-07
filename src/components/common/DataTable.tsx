import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import type { Page } from '@/types';
import { cn } from '@/utils/cn';
import { Pagination } from './Pagination';
import { EmptyState, ErrorState, TableSkeleton } from './States';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Field name sent as `sort=field,dir`. */
  sortKey?: string;
  className?: string;
  /** Hide in the mobile card view. */
  hideOnMobile?: boolean;
  /** Use as the card title on mobile. */
  primary?: boolean;
}

interface Props<T> {
  columns: Column<T>[];
  data?: Page<T> | T[];
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  rowKey: (row: T) => string;
  rowLink?: (row: T) => string;
  sort?: string;
  onSortChange?: (sort: string) => void;
  onPageChange?: (page: number) => void;
  empty?: { title: string; description?: ReactNode; action?: ReactNode };
  className?: string;
}

/**
 * Server-driven table: sorting and pagination are delegated to the API.
 * Renders as stacked cards on small screens (no horizontal page overflow).
 */
export function DataTable<T>({ columns, data, isLoading, error, onRetry, rowKey, rowLink, sort, onSortChange, onPageChange, empty, className }: Props<T>) {
  const navigate = useNavigate();
  const rows = Array.isArray(data) ? data : (data?.content ?? []);
  const page = Array.isArray(data) ? undefined : data;
  const [sortField, sortDir] = (sort ?? '').split(',');

  if (error) return <ErrorState error={error} onRetry={onRetry} />;

  const toggleSort = (key: string) => onSortChange?.(sortField === key && sortDir === 'asc' ? `${key},desc` : `${key},asc`);
  const primary = columns.find((c) => c.primary) ?? columns[0]!;

  return (
    <div className={cn('overflow-hidden rounded-2xl border border-line bg-white shadow-card', className)}>
      {isLoading ? (
        <TableSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState className="rounded-none border-0" title={empty?.title ?? 'Nothing here yet'} description={empty?.description} action={empty?.action} />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <tr>
                  {columns.map((c) => (
                    <TH key={c.key} className={c.className} aria-sort={c.sortKey && sortField === c.sortKey ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      {c.sortKey && onSortChange ? (
                        <button type="button" className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-navy-900" onClick={() => toggleSort(c.sortKey!)}>
                          {c.header}
                          {sortField === c.sortKey ? (sortDir === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ArrowUpDown className="size-3 opacity-40" />}
                        </button>
                      ) : c.header}
                    </TH>
                  ))}
                </tr>
              </THead>
              <TBody>
                {rows.map((row) => (
                  <TR
                    key={rowKey(row)}
                    className={rowLink ? 'cursor-pointer' : undefined}
                    onClick={rowLink ? (e) => { if (!(e.target as HTMLElement).closest('button,a,input,select')) navigate(rowLink(row)); } : undefined}
                  >
                    {columns.map((c) => <TD key={c.key} className={c.className}>{c.cell(row)}</TD>)}
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
          <ul className="divide-y divide-line md:hidden">
            {rows.map((row) => (
              <li key={rowKey(row)}>
                <div
                  className={cn('space-y-2 px-4 py-3', rowLink && 'cursor-pointer active:bg-navy-50')}
                  onClick={rowLink ? (e) => { if (!(e.target as HTMLElement).closest('button,a,input,select')) navigate(rowLink(row)); } : undefined}
                >
                  <div className="font-semibold text-navy-900">{primary.cell(row)}</div>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
                    {columns.filter((c) => c !== primary && !c.hideOnMobile).map((c) => (
                      <div key={c.key} className="min-w-0">
                        <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">{c.header}</dt>
                        <dd className="truncate">{c.cell(row)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </li>
            ))}
          </ul>
          {page && onPageChange && <Pagination page={page.page} totalPages={page.totalPages} totalElements={page.totalElements} size={page.size} onChange={onPageChange} />}
        </>
      )}
    </div>
  );
}
