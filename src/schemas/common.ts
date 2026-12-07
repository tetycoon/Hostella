import { z } from 'zod';

export const phoneSchema = z.string().trim().regex(/^\+?[0-9][0-9\s-]{7,16}$/, 'Enter a valid phone number');
export const emailSchema = z.string().trim().email('Enter a valid email address');
export const optionalEmail = z.union([z.literal(''), emailSchema]).optional();
export const requiredText = (label: string, max = 200) => z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);
export const today = () => new Date().toISOString().slice(0, 10);
export const futureDate = (label: string) => z.string().min(1, `${label} is required`).refine((d) => d >= today(), `${label} cannot be in the past`);
/** Accepts "", undefined or a number-like string from inputs; outputs number | undefined. */
export const optionalNumber = z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().nonnegative().optional());
