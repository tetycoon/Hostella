import { z } from 'zod';
import { emailSchema, optionalEmail, optionalNumber, phoneSchema, requiredText } from './common';

export const enquirySchema = z.object({
  type: z.enum(['ENQUIRY', 'VISIT_REQUEST', 'CONTACT']),
  name: requiredText('Name', 80),
  phone: phoneSchema,
  email: optionalEmail,
  moveInDate: z.string().optional(),
  preferredDate: z.string().optional(),
  budget: optionalNumber,
  message: z.string().max(1000).optional(),
  consent: z.literal(true, { error: 'Please agree to be contacted' }),
}).refine((v) => v.type !== 'VISIT_REQUEST' || !!v.preferredDate, { path: ['preferredDate'], message: 'Choose a preferred visit date' });
export type EnquiryForm = z.input<typeof enquirySchema>;

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, 'Password is required') });
export type LoginForm = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  firstName: requiredText('First name', 50),
  lastName: requiredText('Last name', 50),
  email: emailSchema,
  phone: phoneSchema,
  password: z.string().min(8, 'Use at least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/[0-9]/, 'Include a number'),
  confirmPassword: z.string(),
  terms: z.literal(true, { error: 'Please accept the terms' }),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });
export type RegisterForm = z.input<typeof registerSchema>;
