import type { Address, DocumentRef, ID, ISODate, Money } from './common';

/** Within = Hostella-owned/operated. Beyond = partner property. */
export type OwnershipType = 'WITHIN' | 'BEYOND';

/** Brand category from the Service Architecture deck. */
export type PropertyCategory = 'SELECT' | 'GO' | 'CHAPTERS' | 'CIRCLE' | 'COLLECTIVE';

/** Room product line from the Investor Pitch Deck (see PD-01). */
export type RoomTier = 'COMFORT' | 'LUXURY';

export type PropertyStatus = 'DRAFT' | 'ONBOARDING' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

/** Optional; only shown where applicable (PD-10). */
export type GenderPolicy = 'MALE' | 'FEMALE' | 'CO_LIVING' | 'NOT_SPECIFIED';

export type BedStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'MAINTENANCE' | 'BLOCKED';

export interface PropertyImage {
  id: ID;
  url: string;
  caption?: string;
  isCover?: boolean;
}

export interface Landmark {
  name: string;
  distance: string;
}

export interface Bed {
  id: ID;
  roomId: ID;
  label: string;
  status: BedStatus;
  /** Booking currently holding or occupying this bed. */
  currentBookingId?: ID;
  /** Next date the bed is free, when status is RESERVED/OCCUPIED. */
  availableFrom?: ISODate;
}

export interface Room {
  id: ID;
  propertyId: ID;
  roomNumber: string;
  floor: number;
  sharing: 1 | 2 | 3 | 4;
  tier: RoomTier;
  /** All-inclusive monthly rent per bed. */
  monthlyRent: Money;
  /** Refundable deposit per bed, if any (PD-05). */
  deposit?: Money;
  features: string[];
  beds: Bed[];
}

export interface Property {
  id: ID;
  slug: string;
  name: string;
  ownershipType: OwnershipType;
  category: PropertyCategory;
  status: PropertyStatus;
  /** Ready to be shown to customers (Partner Onboarding stage 8). */
  salesReady: boolean;
  shortDescription: string;
  description: string;
  address: Address;
  genderPolicy: GenderPolicy;
  images: PropertyImage[];
  amenities: string[];
  facilities: string[];
  houseRules: string[];
  nearbyLandmarks: Landmark[];
  partnerId?: ID;
  managerName?: string;
  documents: DocumentRef[];
  createdAt: ISODate;
  updatedAt: ISODate;
  /** True when the record comes from development sample data. */
  isSample?: boolean;
}

/** Read model returned by list/search endpoints. */
export interface PropertySummary extends Omit<Property, 'description' | 'documents' | 'houseRules' | 'facilities' | 'nearbyLandmarks'> {
  startingPrice: Money | null;
  totalRooms: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  sharingOptions: number[];
  tiers: RoomTier[];
}

export interface PropertyDetail extends Property {
  rooms: Room[];
  startingPrice: Money | null;
  totalRooms: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
}

export interface PropertyQuery {
  page?: number;
  size?: number;
  sort?: string;
  q?: string;
  city?: string;
  locality?: string;
  ownershipType?: OwnershipType;
  category?: PropertyCategory;
  status?: PropertyStatus;
  minPrice?: number;
  maxPrice?: number;
  sharing?: number;
  genderPolicy?: GenderPolicy;
  amenities?: string[];
  moveInDate?: ISODate;
  availableOnly?: boolean;
  salesReadyOnly?: boolean;
  partnerId?: ID;
}

export interface PropertyInput {
  name: string;
  ownershipType: OwnershipType;
  category: PropertyCategory;
  status: PropertyStatus;
  shortDescription: string;
  description: string;
  address: Address;
  genderPolicy: GenderPolicy;
  amenities: string[];
  facilities: string[];
  houseRules: string[];
  nearbyLandmarks: Landmark[];
  partnerId?: ID;
  managerName?: string;
  images: PropertyImage[];
}

export interface RoomInput {
  roomNumber: string;
  floor: number;
  sharing: 1 | 2 | 3 | 4;
  tier: RoomTier;
  monthlyRent: Money;
  deposit?: Money;
  features: string[];
}

export interface PropertyPerformance {
  propertyId: ID;
  occupancyRate: number;
  totalBeds: number;
  occupiedBeds: number;
  activeBookings: number;
  revenueVerified: Money;
  openTickets: number;
  monthly: { month: string; occupancyRate: number; revenue: Money }[];
}
