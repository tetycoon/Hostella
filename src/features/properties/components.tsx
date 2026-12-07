import { BedDouble, MapPin, Users, Wifi } from 'lucide-react';
import { Link } from 'react-router';
import { PropertyImage } from '@/components/common/Media';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { CATEGORIES, GENDER_LABELS, ROOM_TIER_LABELS, SHARING_LABELS } from '@/config/catalog';
import type { Bed, PropertyCategory, PropertySummary, Room } from '@/types';
import { cn } from '@/utils/cn';
import { formatMoney } from '@/utils/format';

export function CategoryBadge({ category, className }: { category: PropertyCategory; className?: string }) {
  const c = CATEGORIES[category];
  return (
    <Badge tone={c.ownership === 'WITHIN' ? 'brand' : 'navy'} className={className} title={`${c.ownership === 'WITHIN' ? 'Within (Hostella-owned)' : 'Beyond (partner)'} · ${c.tier}`}>
      {c.label.replace('Hostella ', '')} · {c.tier}
    </Badge>
  );
}

export function PropertyCard({ property, to }: { property: PropertySummary; to: string }) {
  const cover = property.images.find((i) => i.isCover) ?? property.images[0];
  const sharing = property.sharingOptions.map((s) => SHARING_LABELS[s]?.split(' ')[0]).join(' · ');
  return (
    <Link to={to} className="group block overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all hover:-translate-y-0.5 hover:shadow-pop focus-visible:outline-2">
      <div className="relative aspect-[4/3] overflow-hidden">
        <PropertyImage src={cover?.url} alt={`${property.name} — ${cover?.caption ?? 'photo'}`} className="size-full transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute top-3 left-3"><CategoryBadge category={property.category} className="shadow-sm" /></div>
        {property.isSample && <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold tracking-wide text-warning-600 uppercase">Sample</span>}
      </div>
      <div className="space-y-3 p-4">
        <div>
          <h3 className="line-clamp-1 font-bold text-navy-900">{property.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5" />{property.address.locality}, {property.address.city}</p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1"><Users className="size-3.5" />{sharing || '—'}</span>
          <span className="flex items-center gap-1"><BedDouble className="size-3.5" />{property.availableBeds > 0 ? `${property.availableBeds} beds available` : 'Fully occupied'}</span>
          {property.genderPolicy !== 'NOT_SPECIFIED' && <span>{GENDER_LABELS[property.genderPolicy]}</span>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {property.amenities.slice(0, 3).map((a) => <span key={a} className="rounded-full bg-surface px-2 py-0.5 text-[11px] text-ink">{a}</span>)}
          {property.amenities.length > 3 && <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] text-muted">+{property.amenities.length - 3}</span>}
        </div>
        <div className="flex items-end justify-between border-t border-line pt-3">
          <div>
            <p className="text-[11px] text-muted">Starting from</p>
            <p className="text-lg font-bold text-navy-900">{formatMoney(property.startingPrice)}<span className="text-xs font-medium text-muted"> /month</span></p>
          </div>
          <span className="text-sm font-semibold text-brand-700 group-hover:underline">View details →</span>
        </div>
      </div>
    </Link>
  );
}

const BED_STYLES: Record<Bed['status'], string> = {
  AVAILABLE: 'border-success-600/40 bg-success-50 text-success-600 hover:ring-4 hover:ring-success-50',
  RESERVED: 'border-warning-500/40 bg-warning-50 text-warning-600',
  OCCUPIED: 'border-navy-300 bg-navy-100 text-navy-700',
  MAINTENANCE: 'border-danger-600/30 bg-danger-50 text-danger-600',
  BLOCKED: 'border-line bg-surface text-muted',
};

/**
 * Room & bed grid. In select mode only AVAILABLE beds can be chosen —
 * this is the UI half of the "no conflicting bed allocation" rule.
 */
export function BedMap({ rooms, selectedBedId, onSelect, showPrice = true }: { rooms: Room[]; selectedBedId?: string; onSelect?: (room: Room, bed: Bed) => void; showPrice?: boolean }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-xs text-muted">
        {(['AVAILABLE', 'RESERVED', 'OCCUPIED', 'MAINTENANCE'] as const).map((s) => (
          <span key={s} className="flex items-center gap-1.5"><span className={cn('size-3 rounded border', BED_STYLES[s])} />{s.charAt(0) + s.slice(1).toLowerCase()}</span>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rooms.map((room) => (
          <div key={room.id} className="rounded-xl border border-line bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-navy-900">Room {room.roomNumber} <span className="font-normal text-muted">· Floor {room.floor}</span></p>
                <p className="text-xs text-muted">{SHARING_LABELS[room.sharing]} · {ROOM_TIER_LABELS[room.tier]}</p>
              </div>
              {showPrice && <p className="text-right text-sm font-bold text-navy-900">{formatMoney(room.monthlyRent)}<span className="block text-[10px] font-medium text-muted">per bed / month</span></p>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {room.beds.map((bed) => {
                const selectable = !!onSelect && bed.status === 'AVAILABLE';
                const selected = bed.id === selectedBedId;
                return (
                  <button
                    key={bed.id}
                    type="button"
                    disabled={!selectable}
                    onClick={() => onSelect?.(room, bed)}
                    aria-pressed={onSelect ? selected : undefined}
                    aria-label={`Room ${room.roomNumber} bed ${bed.label}: ${bed.status.toLowerCase()}`}
                    className={cn('flex h-12 min-w-12 flex-col items-center justify-center rounded-lg border px-2 text-xs font-bold transition', BED_STYLES[bed.status], selectable ? 'cursor-pointer' : 'cursor-default', selected && 'border-brand-600 bg-brand-600 text-white ring-4 ring-brand-100')}
                  >
                    <BedDouble className="size-4" />{bed.label}
                  </button>
                );
              })}
            </div>
            {room.features.length > 0 && <p className="mt-2 text-[11px] text-muted">{room.features.join(' · ')}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AmenityGrid({ amenities }: { amenities: string[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {amenities.map((a) => (
        <li key={a} className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm"><Wifi className="size-4 shrink-0 text-brand-600" />{a}</li>
      ))}
    </ul>
  );
}

export { StatusBadge };
