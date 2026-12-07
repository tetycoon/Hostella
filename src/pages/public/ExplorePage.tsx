import { SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Field } from '@/components/common/Form';
import { Pagination } from '@/components/common/Pagination';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/common/States';
import { SearchInput } from '@/components/common/Toolbar';
import { Button } from '@/components/ui/button';
import { Checkbox, Switch } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect } from '@/components/ui/input';
import { AMENITIES, CATEGORIES, GENDER_LABELS, labelOptions, SHARING_LABELS } from '@/config/catalog';
import { PropertyCard } from '@/features/properties/components';
import { useLocations, useProperties } from '@/features/properties/queries';
import { useUrlState } from '@/hooks/useUrlState';
import type { GenderPolicy, OwnershipType, PropertyCategory } from '@/types';
import { toInputDate } from '@/utils/format';

const DEFAULTS = { q: '', city: '', locality: '', category: '', ownershipType: '', minPrice: '', maxPrice: '', moveInDate: '', sharing: '', genderPolicy: '', amenities: '', availableOnly: '', sort: 'name,asc' };
type Filters = typeof DEFAULTS;

function FilterFields({ f, set }: { f: Filters; set: (p: Partial<Filters>) => void }) {
  const { data: locations } = useLocations();
  const localities = locations?.find((l) => l.city === f.city)?.localities ?? [];
  const amenities = f.amenities ? f.amenities.split(',') : [];
  return (
    <div className="space-y-4">
      <Field id="f-city" label="City"><NativeSelect id="f-city" value={f.city} onChange={(e) => set({ city: e.target.value, locality: '' })} placeholder="Any city" options={(locations ?? []).map((l) => ({ value: l.city, label: l.city }))} /></Field>
      <Field id="f-loc" label="Locality"><NativeSelect id="f-loc" value={f.locality} disabled={!f.city} onChange={(e) => set({ locality: e.target.value })} placeholder={f.city ? 'Any locality' : 'Choose a city first'} options={localities.map((l) => ({ value: l, label: l }))} /></Field>
      <Field id="f-type" label="Property type">
        <NativeSelect id="f-type" value={f.category || f.ownershipType} onChange={(e) => { const v = e.target.value; if (v === 'WITHIN' || v === 'BEYOND') set({ ownershipType: v, category: '' }); else set({ category: v, ownershipType: '' }); }} placeholder="All types"
          options={[{ value: 'WITHIN', label: 'All Hostella-owned (Within)' }, ...(['SELECT', 'GO', 'CHAPTERS'] as const).map((k) => ({ value: k, label: `${CATEGORIES[k].label} · ${CATEGORIES[k].tier}` })), { value: 'BEYOND', label: 'All partner properties (Beyond)' }, ...(['CIRCLE', 'COLLECTIVE'] as const).map((k) => ({ value: k, label: CATEGORIES[k].label }))]} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="f-min" label="Min budget (₹)"><Input id="f-min" type="number" inputMode="numeric" step={500} min={0} value={f.minPrice} onChange={(e) => set({ minPrice: e.target.value })} /></Field>
        <Field id="f-max" label="Max budget (₹)"><Input id="f-max" type="number" inputMode="numeric" step={500} min={0} value={f.maxPrice} onChange={(e) => set({ maxPrice: e.target.value })} /></Field>
      </div>
      <Field id="f-date" label="Move-in date" hint="Shows properties with a bed free from this date"><Input id="f-date" type="date" min={toInputDate(new Date())} value={f.moveInDate} onChange={(e) => set({ moveInDate: e.target.value })} /></Field>
      <Field id="f-share" label="Room sharing"><NativeSelect id="f-share" value={f.sharing} onChange={(e) => set({ sharing: e.target.value })} placeholder="Any" options={[1, 2, 3].map((s) => ({ value: String(s), label: SHARING_LABELS[s]! }))} /></Field>
      <Field id="f-gender" label="Gender preference" hint="Where applicable"><NativeSelect id="f-gender" value={f.genderPolicy} onChange={(e) => set({ genderPolicy: e.target.value })} placeholder="Any" options={labelOptions(GENDER_LABELS).filter((o) => o.value !== 'NOT_SPECIFIED')} /></Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-navy-900">Amenities</legend>
        <div className="grid grid-cols-1 gap-2">
          {AMENITIES.slice(0, 12).map((a) => (
            <label key={a} className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox checked={amenities.includes(a)} onCheckedChange={(v) => set({ amenities: (v ? [...amenities, a] : amenities.filter((x) => x !== a)).join(',') })} />{a}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
        Only show available beds
        <Switch checked={f.availableOnly === 'true'} onCheckedChange={(v) => set({ availableOnly: v ? 'true' : '' })} />
      </label>
    </div>
  );
}

export default function ExplorePage() {
  const [f, set, page] = useUrlState(DEFAULTS);
  const [mobileFilters, setMobileFilters] = useState(false);
  const query = {
    q: f.q || undefined, city: f.city || undefined, locality: f.locality || undefined,
    category: (f.category || undefined) as PropertyCategory | undefined, ownershipType: (f.ownershipType || undefined) as OwnershipType | undefined,
    minPrice: f.minPrice ? Number(f.minPrice) : undefined, maxPrice: f.maxPrice ? Number(f.maxPrice) : undefined,
    moveInDate: f.moveInDate || undefined, sharing: f.sharing ? Number(f.sharing) : undefined, genderPolicy: (f.genderPolicy || undefined) as GenderPolicy | undefined,
    amenities: f.amenities ? f.amenities.split(',') : undefined, availableOnly: f.availableOnly === 'true' || undefined,
    salesReadyOnly: true, sort: f.sort, page, size: 9,
  };
  const { data, isLoading, isFetching, error, refetch } = useProperties(query);
  const activeCount = Object.entries(f).filter(([k, v]) => v && !['sort', 'q'].includes(k)).length;
  const clear = () => set({ ...DEFAULTS, q: f.q });

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Explore living spaces</h1>
        <p className="mt-1 text-muted">Hostella-owned and curated partner properties, all with the Hostella experience.</p>
      </div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search by name or locality" className="w-full sm:w-80" />
        <div className="flex items-center gap-2">
          <Button variant="secondary" className="lg:hidden" onClick={() => setMobileFilters(true)}><SlidersHorizontal /> Filters{activeCount ? ` (${activeCount})` : ''}</Button>
          <label className="flex items-center gap-2 text-sm text-muted"><span className="hidden sm:inline">Sort</span>
            <NativeSelect className="w-44" value={f.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Sort by" options={[{ value: 'name,asc', label: 'Name (A–Z)' }, { value: 'startingPrice,asc', label: 'Price: low to high' }, { value: 'startingPrice,desc', label: 'Price: high to low' }, { value: 'availableBeds,desc', label: 'Most available' }]} />
          </label>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-24 rounded-2xl border border-line bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Filters</h2>{activeCount > 0 && <button type="button" onClick={clear} className="cursor-pointer text-xs font-semibold text-brand-700 hover:underline">Clear all</button>}</div>
            <FilterFields f={f} set={set} />
          </div>
        </aside>
        <section aria-live="polite" aria-busy={isFetching}>
          <p className="mb-4 text-sm text-muted">{data ? `${data.totalElements} ${data.totalElements === 1 ? 'space' : 'spaces'} found` : ' '}</p>
          {isLoading ? <CardGridSkeleton /> : error ? <ErrorState error={error} onRetry={() => refetch()} /> : !data?.content.length ? (
            <EmptyState title="No spaces match these filters" description="Try widening your budget or clearing some filters. Or tell us what you need and we'll find options for you." action={<div className="flex gap-2"><Button variant="secondary" onClick={clear}><X /> Clear filters</Button><Button asChild><Link to="/contact">Send an enquiry</Link></Button></div>} />
          ) : (
            <>
              <div className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 ${isFetching ? 'opacity-70' : ''}`}>
                {data.content.map((p) => <PropertyCard key={p.id} property={p} to={`/spaces/${p.slug}${f.moveInDate ? `?moveInDate=${f.moveInDate}` : ''}`} />)}
              </div>
              <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-white"><Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalElements} size={data.size} onChange={(p) => set({ page: p })} /></div>
            </>
          )}
        </section>
      </div>

      <Dialog open={mobileFilters} onOpenChange={setMobileFilters}>
        <DialogContent>
          <DialogHeader><DialogTitle>Filters</DialogTitle></DialogHeader>
          <FilterFields f={f} set={set} />
          <div className="sticky bottom-0 mt-6 flex gap-2 bg-white pt-3">
            <Button variant="secondary" className="flex-1" onClick={clear}>Clear</Button>
            <Button className="flex-1" onClick={() => setMobileFilters(false)}>Show {data?.totalElements ?? ''} results</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
