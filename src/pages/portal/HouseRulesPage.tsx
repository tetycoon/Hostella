import { ScrollText } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, PageSkeleton } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMyBookings } from '@/features/bookings/queries';
import { useProperty } from '@/features/properties/queries';
import { holdsBed } from '@/utils/bookingRules';

function PropertyRules({ propertyId }: { propertyId: string }) {
  const { data, isLoading } = useProperty(propertyId);
  if (isLoading || !data) return <PageSkeleton />;
  return (
    <Card>
      <CardHeader><CardTitle>{data.name}</CardTitle></CardHeader>
      <CardContent>
        {!data.houseRules.length ? <p className="text-sm text-muted">The property team has not published house rules yet.</p> : (
          <ol className="list-decimal space-y-2 pl-5 text-sm marker:font-semibold marker:text-brand-600">{data.houseRules.map((r) => <li key={r}>{r}</li>)}</ol>
        )}
      </CardContent>
    </Card>
  );
}

export default function HouseRulesPage() {
  const { data, isLoading } = useMyBookings();
  if (isLoading) return <PageSkeleton />;
  const ids = [...new Set((data ?? []).filter((b) => holdsBed(b.status)).map((b) => b.propertyId))];
  return (
    <div>
      <PageHeader title="House rules" description="Rules set by your property to keep the space comfortable for everyone." />
      {!ids.length ? <EmptyState icon={<ScrollText />} title="No active booking" description="House rules for your property appear here once you have a booking." action={<Button asChild variant="secondary"><Link to="/spaces">Explore spaces</Link></Button>} /> : (
        <div className="space-y-5">{ids.map((id) => <PropertyRules key={id} propertyId={id} />)}</div>
      )}
    </div>
  );
}
