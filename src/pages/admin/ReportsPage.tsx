import { RotateCcw } from 'lucide-react';
import { ExportMenu } from '@/components/common/ExportMenu';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, SampleDataNote, TableSkeleton } from '@/components/common/States';
import { Toolbar } from '@/components/common/Toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { CATEGORIES, labelOptions, OWNERSHIP_LABELS } from '@/config/catalog';
import { Bars, ChartCard, TrendLine } from '@/features/analytics/charts';
import { useReport } from '@/features/analytics/queries';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLocations, useProperties } from '@/features/properties/queries';
import { useUrlState } from '@/hooks/useUrlState';
import type { OwnershipType, PropertyCategory, ReportColumn, ReportKey } from '@/types';
import { formatDate, formatMoney, formatMonth, formatNumber } from '@/utils/format';

const REPORTS: { key: ReportKey; label: string }[] = [
  { key: 'occupancy', label: 'Occupancy' }, { key: 'property-performance', label: 'Property performance' }, { key: 'revenue', label: 'Revenue' },
  { key: 'bookings', label: 'Bookings' }, { key: 'customers', label: 'Customers' }, { key: 'partners', label: 'Partners' },
  { key: 'payments', label: 'Payments' }, { key: 'sales-conversion', label: 'Sales conversion' }, { key: 'support', label: 'Support tickets' },
];

const fmtCell = (v: string | number | null | undefined, c: ReportColumn) => {
  if (v == null || v === '') return '—';
  if (c.format === 'money') return formatMoney(Number(v));
  if (c.format === 'number') return formatNumber(Number(v));
  if (c.format === 'date') return formatDate(String(v));
  if (c.key === 'month' && /^\d{4}-\d{2}$/.test(String(v))) return formatMonth(String(v));
  return String(v);
};

const DEFAULTS = { key: 'occupancy', from: '', to: '', propertyId: '', city: '', category: '', ownershipType: '' };

export default function ReportsPage() {
  const { can } = useAuth();
  const [f, set] = useUrlState(DEFAULTS);
  const locations = useLocations();
  const props = useProperties({ size: 100, sort: 'name,asc' });
  const { data, isLoading, isFetching, error, refetch } = useReport(f.key as ReportKey, {
    from: f.from || undefined, to: f.to || undefined, propertyId: f.propertyId || undefined, city: f.city || undefined,
    category: (f.category || undefined) as PropertyCategory | undefined, ownershipType: (f.ownershipType || undefined) as OwnershipType | undefined,
  });

  return (
    <div>
      <PageHeader title="Reports" description="Computed by the server from current records. Export reflects the filters applied."
        actions={can('reports:export') && data ? <ExportMenu filename={`report-${data.key}`} rows={data.rows} columns={data.columns.map((c) => ({ key: c.key, label: c.label, value: (r: Record<string, string | number | null>) => r[c.key] }))} /> : undefined} />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]" role="tablist" aria-label="Report">
        {REPORTS.map((r) => (
          <button key={r.key} role="tab" aria-selected={f.key === r.key} type="button" onClick={() => set({ key: r.key })} className={`shrink-0 cursor-pointer border-b-2 px-3 py-2 text-sm font-medium ${f.key === r.key ? 'border-brand-600 text-navy-900' : 'border-transparent text-muted hover:text-navy-900'}`}>{r.label}</button>
        ))}
      </div>
      <Toolbar right={<Button variant="ghost" size="sm" onClick={() => set({ ...DEFAULTS, key: f.key })}><RotateCcw /> Reset</Button>}>
        <label className="flex items-center gap-1.5 text-xs text-muted">From<Input type="date" className="w-40" value={f.from} onChange={(e) => set({ from: e.target.value })} /></label>
        <label className="flex items-center gap-1.5 text-xs text-muted">to<Input type="date" className="w-40" value={f.to} onChange={(e) => set({ to: e.target.value })} /></label>
        <NativeSelect aria-label="Ownership" className="sm:w-48" value={f.ownershipType} onChange={(e) => set({ ownershipType: e.target.value, category: '' })} placeholder="Within & Beyond" options={labelOptions(OWNERSHIP_LABELS)} />
        <NativeSelect aria-label="Category" className="sm:w-44" value={f.category} onChange={(e) => set({ category: e.target.value })} placeholder="All categories" options={(Object.keys(CATEGORIES) as PropertyCategory[]).filter((c) => !f.ownershipType || CATEGORIES[c].ownership === f.ownershipType).map((c) => ({ value: c, label: CATEGORIES[c].label }))} />
        <NativeSelect aria-label="City" className="sm:w-36" value={f.city} onChange={(e) => set({ city: e.target.value })} placeholder="All cities" options={(locations.data ?? []).map((l) => ({ value: l.city, label: l.city }))} />
        <NativeSelect aria-label="Property" className="sm:w-52" value={f.propertyId} onChange={(e) => set({ propertyId: e.target.value })} placeholder="All properties" options={(props.data?.content ?? []).map((p) => ({ value: p.id, label: p.name }))} />
      </Toolbar>
      {isLoading ? <TableSkeleton /> : error || !data ? <ErrorState error={error} onRetry={() => refetch()} /> : (
        <div className={`space-y-5 ${isFetching ? 'opacity-70' : ''}`}>
          {data.sampleData && <SampleDataNote>This report is computed from the development dataset.</SampleDataNote>}
          {data.chart && data.rows.length > 0 && (
            <ChartCard title={data.title} description={`Generated ${formatDate(data.generatedAt)}`}>
              {data.chart.type === 'line'
                ? <TrendLine data={data.rows} xKey={data.chart.xKey} series={data.chart.series} format={data.columns.find((c) => c.key === data.chart!.series[0]?.key)?.format === 'money' ? 'money' : 'number'} monthAxis={data.chart.xKey === 'month'} />
                : <Bars data={data.rows} xKey={data.chart.xKey} series={data.chart.series} format={data.columns.find((c) => c.key === data.chart!.series[0]?.key)?.format === 'money' ? 'money' : 'number'} monthAxis={data.chart.xKey === 'month'} />}
            </ChartCard>
          )}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <THead><TR>{data.columns.map((c) => <TH key={c.key} className={c.format === 'money' || c.format === 'number' ? 'text-right' : undefined}>{c.label}</TH>)}</TR></THead>
                <TBody>
                  {!data.rows.length ? <TR><TD colSpan={data.columns.length} className="py-10 text-center text-muted">No data for these filters.</TD></TR> : data.rows.map((r, i) => (
                    <TR key={i}>{data.columns.map((c) => <TD key={c.key} className={c.format === 'money' || c.format === 'number' ? 'text-right tabular-nums' : undefined}>{fmtCell(r[c.key], c)}</TD>)}</TR>
                  ))}
                  {data.totals && <TR className="bg-surface font-semibold">{data.columns.map((c) => <TD key={c.key} className={c.format === 'money' || c.format === 'number' ? 'text-right tabular-nums' : undefined}>{data.totals![c.key] != null ? fmtCell(data.totals![c.key], c) : ''}</TD>)}</TR>}
                </TBody>
              </Table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
