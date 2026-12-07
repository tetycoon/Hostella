import { z } from 'zod';
import { emailSchema, optionalEmail, phoneSchema, requiredText } from './common';

const lines = z.string().max(4000).optional();

export const propertySchema = z.object({
  name: requiredText('Name', 120),
  ownershipType: z.enum(['WITHIN', 'BEYOND']),
  category: z.enum(['SELECT', 'GO', 'CHAPTERS', 'CIRCLE', 'COLLECTIVE']),
  status: z.enum(['DRAFT', 'ONBOARDING', 'ACTIVE', 'INACTIVE', 'ARCHIVED']),
  partnerId: z.string().optional(),
  managerName: z.string().max(80).optional(),
  shortDescription: requiredText('Short description', 200),
  description: requiredText('Description', 4000),
  line1: requiredText('Address line 1', 160),
  line2: z.string().max(160).optional(),
  locality: requiredText('Locality', 80),
  city: requiredText('City', 80),
  state: requiredText('State', 80),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Enter a 6-digit PIN code'),
  genderPolicy: z.enum(['MALE', 'FEMALE', 'CO_LIVING', 'NOT_SPECIFIED']),
  amenities: z.array(z.string()),
  facilities: lines,
  houseRules: lines,
  landmarks: lines,
  imageUrls: lines,
}).superRefine((v, ctx) => {
  const within = ['SELECT', 'GO', 'CHAPTERS'].includes(v.category);
  if ((v.ownershipType === 'WITHIN') !== within) ctx.addIssue({ code: 'custom', path: ['category'], message: v.ownershipType === 'WITHIN' ? 'Within properties use Select, Go or Chapters' : 'Beyond properties use Circle or Collective' });
  if (v.ownershipType === 'BEYOND' && !v.partnerId) ctx.addIssue({ code: 'custom', path: ['partnerId'], message: 'Link the partner who owns this property' });
  (v.imageUrls ?? '').split('\n').map((s) => s.trim()).filter(Boolean).forEach((u) => {
    if (!/^https:\/\//i.test(u)) ctx.addIssue({ code: 'custom', path: ['imageUrls'], message: 'Image links must start with https://' });
  });
});
export type PropertyForm = z.infer<typeof propertySchema>;

export const roomSchema = z.object({
  roomNumber: requiredText('Room number', 20),
  floor: z.coerce.number<number>().int().min(-2).max(100),
  sharing: z.coerce.number<number>().int().min(1).max(4),
  tier: z.enum(['COMFORT', 'LUXURY']),
  monthlyRent: z.coerce.number<number>().positive('Enter the monthly rent'),
  deposit: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().nonnegative().optional()),
  features: z.string().max(500).optional(),
  bedCount: z.coerce.number<number>().int().min(1).max(4),
});
export type RoomForm = z.infer<typeof roomSchema>;

export const leadSchema = z.object({
  name: requiredText('Name', 100),
  phone: phoneSchema,
  email: optionalEmail,
  source: z.enum(['WEBSITE', 'WALK_IN', 'REFERRAL', 'DIGITAL_LISTING', 'SOCIAL', 'INSTITUTION', 'PARTNER', 'PHONE', 'OTHER']),
  segment: z.enum(['B2C', 'B2B']),
  occupation: z.union([z.literal(''), z.enum(['STUDENT', 'PROFESSIONAL', 'OTHER'])]).optional(),
  organisation: z.string().max(120).optional(),
  preferredCity: z.string().max(80).optional(),
  preferredLocality: z.string().max(200).optional(),
  budgetMin: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().positive().optional()),
  budgetMax: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().positive().optional()),
  moveInDate: z.string().optional(),
  sharing: z.string().optional(),
  genderPreference: z.string().optional(),
  preferences: z.string().max(500).optional(),
  note: z.string().max(1000).optional(),
});
export type LeadForm = z.infer<typeof leadSchema>;

export const partnerLeadSchema = z.object({
  businessName: requiredText('Business / property name', 120),
  contactName: requiredText('Contact name', 100),
  phone: phoneSchema,
  email: optionalEmail,
  source: requiredText('Source', 60),
  city: requiredText('City', 80),
  locality: requiredText('Locality', 80),
  propertyType: requiredText('Property type', 60),
  proposedCategory: z.union([z.literal(''), z.enum(['CIRCLE', 'COLLECTIVE'])]).optional(),
  estimatedBeds: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().int().positive().optional()),
  notes: z.string().max(1000).optional(),
});
export type PartnerLeadForm = z.infer<typeof partnerLeadSchema>;

export const userSchema = z.object({
  name: requiredText('Name', 100),
  email: emailSchema,
  phone: z.union([z.literal(''), phoneSchema]).optional(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES_MANAGER', 'SALES_EXECUTIVE', 'CUSTOMER_SUPPORT', 'FINANCE_MANAGER', 'PROPERTY_MANAGER', 'PARTNER_USER', 'CUSTOMER']),
  status: z.enum(['ACTIVE', 'INVITED', 'DISABLED']),
  partnerId: z.string().optional(),
  propertyIds: z.array(z.string()),
});
export type UserForm = z.infer<typeof userSchema>;
