/** Generic stage-gated pipeline behaviour shared by the CRM mocks. */
import type { ProcessDefinition } from '@/config/processes';
import type { Activity, EmployeeRef, PipelineOutcome, StageProgress } from '@/types';
import { badRequest, db, nextId, nowIso, requireStaff } from './kernel';

export interface PipelineRecord<S extends string> {
  id: string;
  stages: StageProgress<S>[];
  activities: Activity[];
  updatedAt: string;
  assignedTo?: EmployeeRef;
  outcome: PipelineOutcome;
}

export function logActivity(rec: { activities: Activity[]; updatedAt: string }, type: Activity['type'], message: string, by: string) {
  rec.activities.unshift({ id: nextId('act'), type, message, by, at: nowIso() });
  rec.updatedAt = nowIso();
}

export function employeeRef(id: string): EmployeeRef {
  const u = db.users.find((x) => x.id === id && x.role !== 'CUSTOMER' && x.role !== 'PARTNER_USER');
  if (!u) throw badRequest('Unknown employee.');
  return { id: u.id, name: u.name };
}

/**
 * Moves a record to `target`. Forward moves are one stage at a time and only
 * when the current stage checklist is complete (the deck's checkpoint).
 */
export function moveStage<S extends string>(
  rec: PipelineRecord<S>, process: ProcessDefinition<S>, current: S, target: S, actor: string,
  extraGuard?: (target: S) => void,
): void {
  const from = process.stages.findIndex((s) => s.key === current);
  const to = process.stages.findIndex((s) => s.key === target);
  if (to < 0) throw badRequest('Unknown stage.');
  if (rec.outcome !== 'OPEN' && rec.outcome !== 'ON_HOLD') throw badRequest('Re-open this record before changing its stage.');
  if (to > from) {
    if (to !== from + 1) throw badRequest('Stages must be completed in order.');
    const open = rec.stages.find((s) => s.stage === current)?.checklist.filter((c) => !c.done) ?? [];
    if (open.length) throw badRequest(`Complete the "${process.stages[from]!.label}" checkpoint first: ${open.map((c) => c.label).join(', ')}.`, 'CHECKPOINT_INCOMPLETE');
  }
  extraGuard?.(target);
  rec.stages.forEach((s, i) => {
    if (i < to) { if (s.status !== 'COMPLETED') { s.status = 'COMPLETED'; s.completedAt = nowIso(); s.completedBy = actor; } }
    else if (i === to) { s.status = 'IN_PROGRESS'; s.startedAt ??= nowIso(); s.completedAt = undefined; }
    else { s.status = 'NOT_STARTED'; s.completedAt = undefined; }
  });
  logActivity(rec, 'STAGE_CHANGE', `Moved to ${process.stages[to]!.label}`, actor);
}

export function toggleChecklist<S extends string>(rec: PipelineRecord<S>, stage: S, itemId: string, done: boolean, actor: string) {
  const st = rec.stages.find((s) => s.stage === stage);
  const item = st?.checklist.find((c) => c.id === itemId);
  if (!st || !item) throw badRequest('Checklist item not found.');
  item.done = done;
  item.doneAt = done ? nowIso() : undefined;
  item.doneBy = done ? actor : undefined;
  rec.updatedAt = nowIso();
}

export function assign<S extends string>(rec: PipelineRecord<S>, employeeId: string, actor: string) {
  rec.assignedTo = employeeRef(employeeId);
  logActivity(rec, 'SYSTEM', `Assigned to ${rec.assignedTo.name}`, actor);
}

export function staffName() {
  return requireStaff().name;
}
