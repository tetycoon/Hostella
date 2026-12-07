import { useState, type ReactNode } from 'react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/input';

interface Props {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  /** Ask for a reason/note before confirming. */
  withNote?: { label: string; required?: boolean };
  onConfirm: (note: string) => Promise<unknown> | void;
}

export function ConfirmDialog({ trigger, title, description, confirmLabel = 'Confirm', tone = 'primary', withNote, onConfirm }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const run = async () => {
    setBusy(true);
    try {
      await onConfirm(note.trim());
      setOpen(false);
      setNote('');
    } finally {
      setBusy(false);
    }
  };
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle className="text-lg font-bold text-navy-900">{title}</AlertDialogTitle>
        <AlertDialogDescription asChild><div className="mt-2 text-sm text-muted">{description}</div></AlertDialogDescription>
        {withNote && (
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="confirm-note">{withNote.label}{withNote.required && ' *'}</Label>
            <Textarea id="confirm-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <AlertDialogCancel asChild><Button variant="secondary">Cancel</Button></AlertDialogCancel>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={busy} disabled={withNote?.required && !note.trim()} onClick={run}>{confirmLabel}</Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
