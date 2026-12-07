import { useState } from 'react';
import { useParams } from 'react-router';
import { KeyValue, StarRating } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { ActivityTimeline } from '@/components/common/Process';
import { ErrorState, PageSkeleton } from '@/components/common/States';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
import { TICKET_CATEGORY_LABELS, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS } from '@/config/catalog';
import { useTicket } from '@/features/support/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import { formatDateTime } from '@/utils/format';

export default function MyTicketDetailPage() {
  const { id } = useParams();
  const { data: t, isLoading, error, refetch } = useTicket(id);
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const reply = useAction((m: string) => api.tickets.reply(id!, m), { success: 'Message sent', invalidate: [qk.tickets], onSuccess: () => setMessage('') });
  const feedback = useAction(() => api.tickets.submitFeedback(id!, rating, comment || undefined), { success: 'Thanks for your feedback', invalidate: [qk.tickets] });

  if (isLoading) return <PageSkeleton />;
  if (error || !t) return <ErrorState error={error} onRetry={() => refetch()} />;
  const resolved = t.status === 'RESOLVED';

  return (
    <div>
      <PageHeader back={{ to: '/portal/support', label: 'Support' }} title={t.subject} description={t.ticketNumber} eyebrow={<StatusBadge status={t.status} label={TICKET_STATUS_LABELS[t.status]} />} />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card><CardHeader><CardTitle>Your request</CardTitle></CardHeader><CardContent>
            <p className="whitespace-pre-line text-sm">{t.description}</p>
            {t.resolutionNotes && <div className="mt-4 rounded-xl bg-success-50 p-3 text-sm"><b className="block text-success-700">Resolution</b>{t.resolutionNotes}</div>}
          </CardContent></Card>
          {resolved && (
            <Card><CardHeader><CardTitle>How did we do?</CardTitle></CardHeader><CardContent>
              {t.feedback ? (
                <div><StarRating value={t.feedback.rating} /><p className="mt-2 text-sm text-muted">{t.feedback.comment || 'No comment'} · {formatDateTime(t.feedback.at)}</p></div>
              ) : (
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (rating) feedback.mutate(); }}>
                  <StarRating value={rating} onChange={setRating} />
                  <Textarea aria-label="Comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Anything we could do better? (optional)" maxLength={500} />
                  <Button type="submit" disabled={!rating} loading={feedback.isPending}>Submit feedback</Button>
                </form>
              )}
            </CardContent></Card>
          )}
          <Card><CardHeader><CardTitle>Updates</CardTitle></CardHeader><CardContent>
            <ActivityTimeline items={t.activities} />
            {!resolved && (
              <form className="mt-5 space-y-2 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); if (message.trim()) reply.mutate(message.trim()); }}>
                <Textarea aria-label="Add a message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Add more details or reply to the team" maxLength={2000} />
                <div className="flex justify-end"><Button type="submit" disabled={!message.trim()} loading={reply.isPending}>Send</Button></div>
              </form>
            )}
          </CardContent></Card>
        </div>
        <Card className="h-fit"><CardHeader><CardTitle>Details</CardTitle></CardHeader><CardContent>
          <KeyValue cols={1} items={[
            { label: 'Property', value: t.propertyName }, { label: 'Category', value: TICKET_CATEGORY_LABELS[t.category] },
            { label: 'Priority', value: TICKET_PRIORITY_LABELS[t.priority] }, { label: 'Assigned to', value: t.assignedTo?.name ?? 'Being assigned' },
            { label: 'Raised', value: formatDateTime(t.createdAt) }, { label: 'Resolved', value: t.resolvedAt ? formatDateTime(t.resolvedAt) : '—' },
          ]} />
        </CardContent></Card>
      </div>
    </div>
  );
}
