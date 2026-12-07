import { Check, CircleDot, FileText, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/misc';
import type { ProcessDefinition } from '@/config/processes';
import type { Activity, StageProgress } from '@/types';
import { cn } from '@/utils/cn';
import { formatRelative } from '@/utils/format';

/** Horizontal (desktop) / compact (mobile) progress tracker for a process. */
export function StageStepper<K extends string>({ process, current, stages, onSelect, selected }: { process: ProcessDefinition<K>; current: K; stages?: StageProgress<K>[]; onSelect?: (k: K) => void; selected?: K }) {
  const idx = process.stages.findIndex((s) => s.key === current);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs text-muted sm:hidden">
        <span>Stage {idx + 1} of {process.stages.length}</span>
        <span className="font-semibold text-navy-900">{process.stages[idx]?.label}</span>
      </div>
      <Progress value={((idx + 1) / process.stages.length) * 100} className="sm:hidden" />
      <ol className="hidden items-start sm:flex" aria-label={`${process.name} progress`}>
        {process.stages.map((s, i) => {
          const st = stages?.find((x) => x.stage === s.key)?.status;
          const done = st === 'COMPLETED' || (st === undefined && i < idx);
          const active = s.key === current;
          return (
            <li key={s.key} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && <span className={cn('absolute top-4 right-1/2 h-0.5 w-full -translate-y-1/2', done || active ? 'bg-brand-600' : 'bg-line')} aria-hidden />}
              <button
                type="button"
                disabled={!onSelect}
                onClick={() => onSelect?.(s.key)}
                className={cn(
                  'relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors',
                  done ? 'border-brand-600 bg-brand-600 text-white' : active ? 'border-brand-600 bg-white text-brand-700' : 'border-line bg-white text-muted',
                  onSelect && 'cursor-pointer hover:ring-4 hover:ring-brand-100',
                  selected === s.key && 'ring-4 ring-brand-100',
                )}
                aria-current={active ? 'step' : undefined}
                aria-label={`${s.label}${done ? ' (completed)' : active ? ' (current)' : ''}`}
              >
                {done ? <Check className="size-4" /> : i + 1}
              </button>
              <span className={cn('mt-1.5 px-1 text-[11px] leading-tight font-medium', active ? 'text-navy-900' : 'text-muted')}>{s.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Stage card: documents/tools + checkpoint + checklist, straight from the Service Architecture tables. */
export function StagePanel<K extends string>({ process, stageKey, progress, onToggle, disabled, footer }: {
  process: ProcessDefinition<K>; stageKey: K; progress?: StageProgress<K>; onToggle?: (itemId: string, done: boolean) => void; disabled?: boolean; footer?: ReactNode;
}) {
  const def = process.stages.find((s) => s.key === stageKey)!;
  const items = progress?.checklist ?? [];
  const doneCount = items.filter((i) => i.done).length;
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Stage {process.stages.indexOf(def) + 1} · {process.name}</p>
          <h3 className="mt-0.5 text-lg font-bold text-navy-900">{def.label}</h3>
        </div>
        {progress && <StatusBadgeInline status={progress.status} />}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">Documents / tools</p>
          <div className="flex flex-wrap gap-1.5">
            {def.tools.map((t) => <Badge key={t} tone="neutral"><FileText className="size-3" />{t}</Badge>)}
          </div>
        </div>
        <div>
          <p className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
            Method / checkpoint {def.proposed && <Badge tone="warning" title="Not specified in the source deck — pending confirmation (PD-03)">Proposed</Badge>}
          </p>
          <p className="text-sm text-ink">{def.checkpoint}</p>
        </div>
      </div>
      {items.length > 0 && (
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold tracking-wide text-muted uppercase">Checklist</span>
            <span className="text-muted tabular-nums">{doneCount}/{items.length}</span>
          </div>
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.id}>
                <label className={cn('flex items-start gap-3 rounded-lg px-2 py-1.5', !disabled && onToggle && 'cursor-pointer hover:bg-navy-50/60')}>
                  <Checkbox checked={item.done} disabled={disabled || !onToggle} onCheckedChange={(v) => onToggle?.(item.id, v === true)} className="mt-0.5" />
                  <span className={cn('text-sm', item.done && 'text-muted line-through')}>{item.label}</span>
                  {item.doneBy && <span className="ml-auto shrink-0 text-xs text-muted">{item.doneBy}</span>}
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      {footer && <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">{footer}</div>}
    </div>
  );
}

function StatusBadgeInline({ status }: { status: string }) {
  const tone = status === 'COMPLETED' ? 'success' : status === 'IN_PROGRESS' ? 'info' : status === 'BLOCKED' ? 'danger' : 'neutral';
  return <Badge tone={tone}>{status === 'NOT_STARTED' ? <Lock className="size-3" /> : <CircleDot className="size-3" />}{status.replace('_', ' ').toLowerCase()}</Badge>;
}

export function ActivityTimeline({ items, emptyText = 'No activity yet.' }: { items: Activity[]; emptyText?: string }) {
  if (!items.length) return <p className="text-sm text-muted">{emptyText}</p>;
  const sorted = [...items].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <ol className="relative space-y-4 border-l border-line pl-5">
      {sorted.map((a) => (
        <li key={a.id} className="relative">
          <span className={cn('absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-white', a.type === 'STAGE_CHANGE' || a.type === 'STATUS_CHANGE' ? 'bg-brand-600' : a.type === 'SYSTEM' ? 'bg-navy-300' : 'bg-navy-600')} />
          <p className="text-sm text-ink">{a.message}</p>
          <p className="text-xs text-muted">{a.by} · {formatRelative(a.at)} · {a.type.replace('_', ' ').toLowerCase()}</p>
        </li>
      ))}
    </ol>
  );
}

export interface BoardItem { id: string; title: ReactNode; subtitle?: ReactNode; meta?: ReactNode; link: string }

/** Kanban board by stage. Moving cards happens on the detail page so checkpoints are respected. */
export function StageBoard<K extends string>({ process, groups }: { process: ProcessDefinition<K>; groups: Record<K, BoardItem[]> }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div className="flex min-w-max gap-3">
        {process.stages.map((s) => {
          const items = groups[s.key] ?? [];
          return (
            <section key={s.key} className="flex w-64 shrink-0 flex-col rounded-2xl bg-navy-50/70 p-2.5" aria-label={s.label}>
              <header className="mb-2 flex items-center justify-between px-1.5">
                <h3 className="text-xs font-bold tracking-wide text-navy-800 uppercase">{s.label}</h3>
                <span className="rounded-full bg-white px-2 text-xs font-semibold text-muted">{items.length}</span>
              </header>
              <div className="flex max-h-[62vh] flex-col gap-2 overflow-y-auto">
                {items.map((it) => (
                  <Link key={it.id} to={it.link} className="block rounded-xl border border-line bg-white p-3 shadow-xs transition-shadow hover:shadow-card focus-visible:outline-2">
                    <div className="text-sm font-semibold text-navy-900">{it.title}</div>
                    {it.subtitle && <div className="mt-0.5 text-xs text-muted">{it.subtitle}</div>}
                    {it.meta && <div className="mt-2 flex flex-wrap items-center gap-1.5">{it.meta}</div>}
                  </Link>
                ))}
                {!items.length && <p className="px-1.5 py-4 text-center text-xs text-muted">No records</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
