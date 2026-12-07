/** Display labels and option lists. Brand copy is taken from the source decks. */
import type {
  BookingStatus, GenderPolicy, LeadSource, OwnershipType, PaymentMethod, PaymentStatus, PaymentType,
  PropertyCategory, PropertyStatus, RoomTier, TicketCategory, TicketPriority, TicketStatus,
} from '@/types';

export interface CategoryInfo {
  key: PropertyCategory;
  label: string;
  ownership: OwnershipType;
  tier: string;
  tagline: string;
}

export const CATEGORIES: Record<PropertyCategory, CategoryInfo> = {
  SELECT: { key: 'SELECT', label: 'Hostella Select', ownership: 'WITHIN', tier: 'Premium', tagline: 'Premium living, operated by Hostella' },
  GO: { key: 'GO', label: 'Hostella Go', ownership: 'WITHIN', tier: 'Budget', tagline: 'Budget-friendly, Hostella standard' },
  CHAPTERS: { key: 'CHAPTERS', label: 'Hostella Chapters', ownership: 'WITHIN', tier: 'Signature', tagline: 'Signature spaces with character' },
  CIRCLE: { key: 'CIRCLE', label: 'Hostella Circle', ownership: 'BEYOND', tier: 'Curated Partner', tagline: 'Their space. Our experience.' },
  COLLECTIVE: { key: 'COLLECTIVE', label: 'Hostella Collective', ownership: 'BEYOND', tier: 'Curated Partner', tagline: 'Their space. Our experience.' },
};

export const OWNERSHIP_LABELS: Record<OwnershipType, string> = {
  WITHIN: 'Within · Hostella-owned',
  BEYOND: 'Beyond · Partner property',
};

export const CATEGORIES_BY_OWNERSHIP: Record<OwnershipType, PropertyCategory[]> = {
  WITHIN: ['SELECT', 'GO', 'CHAPTERS'],
  BEYOND: ['CIRCLE', 'COLLECTIVE'],
};

export const ROOM_TIER_LABELS: Record<RoomTier, string> = { COMFORT: 'Comfort', LUXURY: 'Luxury' };

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  DRAFT: 'Draft', ONBOARDING: 'Onboarding', ACTIVE: 'Active', INACTIVE: 'Inactive', ARCHIVED: 'Archived',
};

export const GENDER_LABELS: Record<GenderPolicy, string> = {
  MALE: 'Men only', FEMALE: 'Women only', CO_LIVING: 'Co-living', NOT_SPECIFIED: 'Not specified',
};

export const SHARING_LABELS: Record<number, string> = { 1: 'Single', 2: 'Twin sharing', 3: 'Triple sharing', 4: 'Quad sharing' };

/** Amenity vocabulary drawn from "The Living Experience" slide. */
export const AMENITIES = [
  'High-speed Wi-Fi', 'Power backup', 'RO water', 'Laundry', 'Scheduled housekeeping', 'Secure access',
  'CCTV', 'Fitness access', 'Common lounge', 'Study / work area', 'Recreation area', 'Fully furnished',
  'Meals', 'Air conditioning', 'Attached bathroom', 'Parking',
] as const;

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING_AVAILABILITY: 'Awaiting availability',
  PENDING_PAYMENT: 'Awaiting payment',
  PAYMENT_UNDER_VERIFICATION: 'Payment under verification',
  CONFIRMED: 'Confirmed',
  CHECKED_IN: 'Checked in',
  COMPLETED: 'Completed',
  CANCELLATION_REQUESTED: 'Cancellation requested',
  CANCELLED: 'Cancelled',
  REJECTED: 'Rejected',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus | 'NOT_INITIATED', string> = {
  NOT_INITIATED: 'Not initiated', DUE: 'Due', INITIATED: 'Initiated', AWAITING_VERIFICATION: 'Awaiting verification',
  VERIFIED: 'Verified', FAILED: 'Failed', REFUNDED: 'Refunded', CANCELLED: 'Cancelled',
};

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  BOOKING_ADVANCE: 'Booking advance', DEPOSIT: 'Deposit', MONTHLY_RENT: 'Monthly rent', REFUND: 'Refund', PARTNER_PAYOUT: 'Partner payout',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  UPI: 'UPI', CARD: 'Card', NET_BANKING: 'Net banking', BANK_TRANSFER: 'Bank transfer', CASH: 'Cash',
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Open', IN_PROGRESS: 'In progress', WAITING: 'Waiting', RESOLVED: 'Resolved',
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', URGENT: 'Urgent' };

export const TICKET_CATEGORY_LABELS: Record<TicketCategory, string> = {
  MAINTENANCE: 'Maintenance', HOUSEKEEPING: 'Housekeeping', WIFI: 'Wi-Fi / Internet', FOOD: 'Food', LAUNDRY: 'Laundry',
  BILLING: 'Billing', SAFETY: 'Safety & security', ACCESS: 'Access / keys', ROOMMATE: 'Roommate', MOVE_OUT: 'Move-out',
  RENEWAL: 'Renewal', OTHER: 'Other',
};

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  WEBSITE: 'Website', WALK_IN: 'Walk-in', REFERRAL: 'Resident referral', DIGITAL_LISTING: 'Digital listing',
  SOCIAL: 'Social media', INSTITUTION: 'Institution', PARTNER: 'Partner', PHONE: 'Phone', OTHER: 'Other',
};

export function labelOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}
