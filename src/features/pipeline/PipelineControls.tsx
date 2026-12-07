import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StagePanel, StageStepper } from '@/components/common/Process';
import { Button } from '@/components/ui/button';
import { NativeSelect, Textarea } from '@/components/ui/input';
import type { ProcessDefinition } from '@/config/processes';
import { useEmployees } from '@/features/users/queries';
import type { ActivityType, EmployeeRef, PipelineOutcome, StageProgress } from '@/types';

/**
 * Stage tracker + the selected stage's tools, checkpoint and checklist.
 * Forward moves are offered one stage at a time; the backend enforces the checkpoint.
 */
export function StageWorkspace<K extends string>({ process, current, stages, editable, onToggle, onMove, moving, footer, allowBack = true }: {
  process: ProcessDefinition<K>; current: K; stages: StageProgress<K>[]; editable: boolean;
  onToggle: (stage: K, itemId: string, done: boolean) => void; onMove: (stage: K) => Promise<unknown>; moving?: boolean; footer?: (stage: K) => ReactNode; allowBack?: boolean;
}) {
  const [selected, setSelected] = useState<K>(current);
  const sel = stages.some((s) => s.stage === selected) ? selected : current;
  const idx = process.stages.findIndex((s) => s.key === current);
  const next = process.stages[idx + 1];
  const prev = process.stages[idx - 1];
  const progress = stages.find((s) => s.stage === sel);
  const openItems = stages.find((s) => s.stage === current)?.checklist.filter((c) => !c.done).length ?? 0;
  const isCurrent = sel === current;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-white p-4 shadow-card"><StageStepper process={process} current={current} stages={stages} onSelect={setSelected} selected={sel} /></div>
      <StagePanel process={process} stageKey={sel} progress={progress} disabled={!editable || !isCurrent} onToggle={(itemId, done) => onToggle(sel, itemId, done)}
        footer={editable && isCurrent ? (
          <>
            {next && <Button onClick={() => onMove(next.key).then(() => setSelected(next.key)).catch(() => undefined)} loading={moving} disabled={openItems > 0} title={openItems ? 'Complete the checklist first' : undefined}>Complete & move to {next.label} <ArrowRight /></Button>}
            {openItems > 0 && next && <span className="text-xs text-muted">{openItems} checklist item{openItems > 1 ? 's' : ''} open</span>}
            {prev && allowBack && <ConfirmDialog trigger={<Button variant="ghost" className="ml-auto"><ArrowLeft /> Back to {prev.label}</Button>} title={`Move back to ${prev.label}?`} description="Use this to correct a stage moved by mistake. The move is logged." confirmLabel="Move back" onConfirm={() => onMove(prev.key).then(() => setSelected(prev.key))} />}
            {footer?.(sel)}
          </>
        ) : footer?.(sel)} />
    </div>
  );
}

const ACTIVITY_TYPES: { value: ActivityType; label: string }[] = [
  { value: 'NOTE', label: 'Note' }, { value: 'CALL', label: 'Call' }, { value: 'WHATSAPP', label: 'WhatsApp' }, { value: 'EMAIL', label: 'Email' }, { value: 'MEETING', label: 'Meeting' }, { value: 'VISIT', label: 'Visit' },
];

export function ActivityComposer({ onSubmit, busy }: { onSubmit: (a: { type: ActivityType; message: string }) => Promise<unknown>; busy?: boolean }) {
  const [type, setType] = useState<ActivityType>('NOTE');
  const [message, setMessage] = useState('');
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (message.trim()) onSubmit({ type, message: message.trim() }).then(() => setMessage('')).catch(() => undefined); }}>
      <Textarea aria-label="Activity" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Log a call, message or note" maxLength={2000} />
      <div className="flex gap-2"><NativeSelect aria-label="Activity type" className="w-36" value={type} onChange={(e) => setType(e.target.value as ActivityType)} options={ACTIVITY_TYPES} /><Button type="submit" size="sm" variant="secondary" disabled={!message.trim()} loading={busy} className="ml-auto">Log activity</Button></div>
    </form>
  );
}

export function AssignControl({ value, onChange, disabled }: { value?: EmployeeRef; onChange: (id: string) => void; disabled?: boolean }) {
  const { data } = useEmployees();
  return (
    <NativeSelect aria-label="Assigned to" value={value?.id ?? ''} disabled={disabled} onChange={(e) => e.target.value && onChange(e.target.value)} placeholder="Unassigned"
      options={(data ?? []).map((e) => ({ value: e.id, label: e.name }))} />
  );
}

export const OUTCOME_LABELS: Record<PipelineOutcome, string> = { OPEN: 'Open', WON: 'Won', LOST: 'Lost', ON_HOLD: 'On hold' };

export function OutcomeControl({ value, onChange, disabled }: { value: PipelineOutcome; onChange: (o: PipelineOutcome, reason?: string) => Promise<unknown>; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {value !== 'OPEN' && <Button size="sm" variant="secondary" disabled={disabled} onClick={() => onChange('OPEN')}>Re-open</Button>}
      {value === 'OPEN' && <Button size="sm" variant="secondary" disabled={disabled} onClick={() => onChange('ON_HOLD')}>Put on hold</Button>}
      {value !== 'LOST' && <ConfirmDialog trigger={<Button size="sm" variant="ghost" disabled={disabled}>Mark lost</Button>} title="Mark as lost?" description="The record leaves the active pipeline. You can re-open it later." tone="danger" confirmLabel="Mark lost" withNote={{ label: 'Reason', required: true }} onConfirm={(r) => onChange('LOST', r)} />}
    </div>
  );
}
