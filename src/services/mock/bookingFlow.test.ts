import { describe, expect, it } from 'vitest';
import { mockServices as api } from './index';
import { db } from '@/mocks/db';

const customerDetails = {
  firstName: 'Test', lastName: 'Resident', email: 'resident@hostella.test', phone: '+91 90000 11111',
  occupation: 'PROFESSIONAL' as const, emergencyContactName: 'Parent', emergencyContactPhone: '+91 90000 22222',
};

async function freeBeyondBed() {
  await api.auth.login({ email: 'resident@hostella.test', password: 'x' });
  const prop = db.properties.find((p) => p.id === 'p-circle-maple')!;
  const moveIn = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const rooms = await api.properties.availability(prop.id, moveIn);
  const room = rooms.find((r) => r.beds.some((b) => b.status === 'AVAILABLE'))!;
  const bed = room.beds.find((b) => b.status === 'AVAILABLE')!;
  return { prop, room, bed, moveIn };
}

describe('booking lifecycle (mock backend)', () => {
  it('confirms only after partner acknowledgement AND finance verification', async () => {
    const { prop, room, bed, moveIn } = await freeBeyondBed();
    let booking = await api.bookings.create({ propertyId: prop.id, roomId: room.id, bedId: bed.id, moveInDate: moveIn, customer: customerDetails, source: 'WEBSITE' });
    expect(booking.status).toBe('PENDING_AVAILABILITY');

    // Double booking of the same bed is rejected
    await expect(api.bookings.create({ propertyId: prop.id, roomId: room.id, bedId: bed.id, moveInDate: moveIn, customer: customerDetails, source: 'WEBSITE' })).rejects.toMatchObject({ status: 409 });

    const init = await api.payments.initiate(booking.id, 'UPI');
    expect(init.simulated).toBe(true);
    const pay = await api.payments.simulateGatewayCompletion(init.paymentId, 'COMPLETED');
    expect(pay.status).toBe('AWAITING_VERIFICATION');
    expect(pay.receiptNumber).toBeUndefined();
    await expect(api.payments.downloadReceipt(pay.id)).rejects.toMatchObject({ status: 400 });

    booking = await api.bookings.get(booking.id);
    expect(booking.status).toBe('PENDING_AVAILABILITY');

    await api.auth.login({ email: 'partner@maple.test', password: 'x' });
    booking = await api.bookings.partnerRespond(booking.id, 'ACKNOWLEDGED');
    expect(booking.status).toBe('PAYMENT_UNDER_VERIFICATION');

    // Partners and customers cannot verify payments
    await expect(api.payments.verify(pay.id, 'UTR123')).rejects.toMatchObject({ status: 403 });

    await api.auth.login({ email: 'finance@hostella.test', password: 'x' });
    const verified = await api.payments.verify(pay.id, 'UTR123');
    expect(verified.status).toBe('VERIFIED');
    expect(verified.receiptNumber).toBeTruthy();

    booking = await api.bookings.get(booking.id);
    expect(booking.status).toBe('CONFIRMED');
    expect(db.onboarding.some((c) => c.bookingId === booking.id)).toBe(true);
  });

  it('partner users cannot read other partners', async () => {
    await api.auth.login({ email: 'partner@maple.test', password: 'x' });
    await expect(api.partners.get('pt-commons')).rejects.toMatchObject({ status: 403 });
  });

  it('pipeline stages are gated by the checkpoint checklist', async () => {
    await api.auth.login({ email: 'salesmanager@hostella.test', password: 'x' });
    const lead = await api.sales.create({ name: 'Gate Test', phone: '+91 9', source: 'WEBSITE', segment: 'B2C', requirements: {} });
    await expect(api.sales.moveStage(lead.id, 'QUALIFY')).rejects.toMatchObject({ code: 'CHECKPOINT_INCOMPLETE' });
    await expect(api.sales.moveStage(lead.id, 'MATCH')).rejects.toMatchObject({ status: 400 });
  });
});
