import { z } from 'zod';
import { emailSchema, futureDate, phoneSchema, requiredText } from './common';

export const customerDetailsSchema = z.object({
  firstName: requiredText('First name', 50),
  lastName: requiredText('Last name', 50),
  email: emailSchema,
  phone: phoneSchema,
  occupation: z.enum(['STUDENT', 'PROFESSIONAL', 'OTHER']),
  organisation: z.string().max(120).optional(),
  emergencyContactName: requiredText('Emergency contact name', 80),
  emergencyContactPhone: phoneSchema,
  specialRequests: z.string().max(500).optional(),
});
export type CustomerDetailsForm = z.infer<typeof customerDetailsSchema>;

export const profileSchema = customerDetailsSchema.omit({ email: true, specialRequests: true }).extend({
  emergencyContactName: z.string().max(80).optional(),
  emergencyContactPhone: z.union([z.literal(''), phoneSchema]).optional(),
});
export type ProfileForm = z.infer<typeof profileSchema>;

export const ticketSchema = z.object({
  propertyId: z.string().min(1, 'Choose the property'),
  category: z.enum(['MAINTENANCE', 'HOUSEKEEPING', 'WIFI', 'FOOD', 'LAUNDRY', 'BILLING', 'SAFETY', 'ACCESS', 'ROOMMATE', 'MOVE_OUT', 'RENEWAL', 'OTHER']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  subject: requiredText('Subject', 120),
  description: requiredText('Description', 2000),
});
export type TicketForm = z.infer<typeof ticketSchema>;

export const renewalSchema = z.object({
  bookingId: z.string().min(1, 'Choose a booking'),
  requestedUntil: futureDate('Extend until'),
  note: z.string().max(500).optional(),
});
export type RenewalForm = z.infer<typeof renewalSchema>;
