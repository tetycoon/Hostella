import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Field, fieldA11y } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect } from '@/components/ui/input';
import { labelOptions, ROOM_TIER_LABELS, SHARING_LABELS } from '@/config/catalog';
import { useAction } from '@/hooks/useMutationToast';
import { roomSchema, type RoomForm } from '@/schemas/admin';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Room, RoomInput } from '@/types';

export function RoomDialog({ propertyId, room, open, onOpenChange }: { propertyId: string; room?: Room; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<z.input<typeof roomSchema>, unknown, RoomForm>({
    resolver: zodResolver(roomSchema),
    values: {
      roomNumber: room?.roomNumber ?? '', floor: room?.floor ?? 0, sharing: room?.sharing ?? 2, tier: room?.tier ?? 'COMFORT',
      monthlyRent: room?.monthlyRent ?? '', deposit: room?.deposit ?? '', features: room?.features.join(', ') ?? '', bedCount: room?.beds.length ?? 2,
    } as z.input<typeof roomSchema>,
  });
  const save = useAction((v: RoomForm) => {
    const input: RoomInput = { roomNumber: v.roomNumber, floor: v.floor, sharing: v.sharing as RoomInput['sharing'], tier: v.tier, monthlyRent: v.monthlyRent, deposit: v.deposit, features: (v.features ?? '').split(',').map((s) => s.trim()).filter(Boolean) };
    return room ? api.properties.updateRoom(propertyId, room.id, input) : api.properties.addRoom(propertyId, { ...input, bedCount: v.bedCount });
  }, { success: room ? 'Room updated' : 'Room added', invalidate: [qk.properties], onSuccess: () => onOpenChange(false) });
  const e = errors;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{room ? `Edit room ${room.roomNumber}` : 'Add room'}</DialogTitle></DialogHeader>
        <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
          <Field id="rm-no" label="Room number" error={e.roomNumber?.message} required><Input {...register('roomNumber')} {...fieldA11y('rm-no', e.roomNumber?.message)} /></Field>
          <Field id="rm-fl" label="Floor" error={e.floor?.message} required><Input type="number" {...register('floor')} {...fieldA11y('rm-fl', e.floor?.message)} /></Field>
          <Field id="rm-sh" label="Sharing" required><NativeSelect id="rm-sh" {...register('sharing')} options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: SHARING_LABELS[n]! }))} /></Field>
          <Field id="rm-tier" label="Room tier" required hint="Comfort / Luxury (see PD-01)"><NativeSelect id="rm-tier" {...register('tier')} options={labelOptions(ROOM_TIER_LABELS)} /></Field>
          <Field id="rm-rent" label="Monthly rent per bed (₹)" error={e.monthlyRent?.message} required><Input type="number" inputMode="numeric" min={0} step={100} {...register('monthlyRent')} {...fieldA11y('rm-rent', e.monthlyRent?.message)} /></Field>
          <Field id="rm-dep" label="Deposit per bed (₹)" hint="Leave blank until the deposit policy is set (PD-05)" error={e.deposit?.message}><Input type="number" inputMode="numeric" min={0} step={100} {...register('deposit')} {...fieldA11y('rm-dep', e.deposit?.message)} /></Field>
          {!room && <Field id="rm-beds" label="Number of beds" error={e.bedCount?.message} required><Input type="number" min={1} max={4} {...register('bedCount')} {...fieldA11y('rm-beds', e.bedCount?.message)} /></Field>}
          <Field id="rm-feat" label="Features" hint="Comma separated, e.g. Balcony, Attached bathroom" className="sm:col-span-2"><Input id="rm-feat" {...register('features')} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={save.isPending}>{room ? 'Save' : 'Add room'}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
