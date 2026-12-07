import { MessageSquareHeart } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { StarRating } from '@/components/common/Media';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, PageSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
import { useMyOnboarding } from '@/features/onboarding/queries';
import { useMyTickets } from '@/features/support/queries';
import { useAction } from '@/hooks/useMutationToast';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { OnboardingCase } from '@/types';
import { formatDate } from '@/utils/format';

function StayFeedback({ c }: { c: OnboardingCase }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const submit = useAction(() => api.onboarding.submitFeedback(c.id, rating, comment || undefined), { success: 'Thanks for sharing your experience', invalidate: [qk.onboarding] });
  return (
    <Card>
      <CardHeader><CardTitle>Move-in experience · {c.propertyName}</CardTitle><span className="text-xs text-muted">Moved in {formatDate(c.moveInDate)}</span></CardHeader>
      <CardContent>
        {c.feedback ? (
          <div><StarRating value={c.feedback.rating} /><p className="mt-2 text-sm text-muted">{c.feedback.comment || 'No comment'} · shared {formatDate(c.feedback.at)}</p></div>
        ) : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (rating) submit.mutate(); }}>
            <p className="text-sm text-muted">How was your booking and move-in?</p>
            <StarRating value={rating} onChange={setRating} />
            <Textarea aria-label="Comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="What went well, and what could be better? (optional)" />
            <Button type="submit" disabled={!rating} loading={submit.isPending}>Submit feedback</Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export default function FeedbackPage() {
  const onboarding = useMyOnboarding();
  const tickets = useMyTickets();
  if (onboarding.isLoading || tickets.isLoading) return <PageSkeleton />;
  const cases = (onboarding.data ?? []).filter((c) => !!c.checkIn || c.feedback);
  const pendingTickets = (tickets.data ?? []).filter((t) => t.status === 'RESOLVED' && !t.feedback);
  return (
    <div>
      <PageHeader title="Feedback" description="Your feedback goes straight to the team responsible." />
      {!cases.length && !pendingTickets.length ? (
        <EmptyState icon={<MessageSquareHeart />} title="Nothing to review right now" description="You can rate your move-in after check-in, and each support request once it's resolved." />
      ) : (
        <div className="space-y-5">
          {cases.map((c) => <StayFeedback key={c.id} c={c} />)}
          {pendingTickets.length > 0 && (
            <Card><CardHeader><CardTitle>Resolved requests awaiting your rating</CardTitle></CardHeader><CardContent>
              <ul className="divide-y divide-line">{pendingTickets.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5"><span className="text-sm">{t.subject} <span className="text-muted">· {t.ticketNumber}</span></span><Button asChild size="sm" variant="secondary"><Link to={`/portal/support/${t.id}`}>Rate</Link></Button></li>
              ))}</ul>
            </CardContent></Card>
          )}
        </div>
      )}
    </div>
  );
}
