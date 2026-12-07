import type { ID, ISODate, Money } from './common';
import type { OwnershipType, PropertyCategory } from './property';

export interface AdminDashboardSummary {
  totalProperties: number;
  ownedProperties: number;
  partnerProperties: number;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  occupancyRate: number;
  activeBookings: number;
  pendingBookings: number;
  monthlyRevenueVerified: Money;
  pendingPayments: Money;
  openTickets: number;
  occupancyTrend: { month: string; occupancyRate: number }[];
  revenueTrend: { month: string; revenue: Money }[];
  bookingTrend: { month: string; created: number; confirmed: number }[];
  propertyPerformance: { propertyId: ID; name: string; category: PropertyCategory; occupancyRate: number; revenue: Money }[];
  recentActivity: { id: ID; message: string; at: ISODate; link?: string }[];
  pendingTasks: { id: ID; label: string; count: number; link: string }[];
  /** True when computed from the development dataset. */
  sampleData: boolean;
}

export interface ReportFilters {
  from?: ISODate;
  to?: ISODate;
  propertyId?: ID;
  city?: string;
  category?: PropertyCategory;
  ownershipType?: OwnershipType;
}

export type ReportKey =
  | 'occupancy' | 'property-performance' | 'revenue' | 'bookings' | 'customers'
  | 'partners' | 'payments' | 'sales-conversion' | 'support';

export interface ReportColumn {
  key: string;
  label: string;
  format?: 'money' | 'percent' | 'number' | 'date' | 'text';
}

export interface ReportResult {
  key: ReportKey;
  title: string;
  generatedAt: ISODate;
  columns: ReportColumn[];
  rows: Record<string, string | number | null>[];
  chart?: { type: 'bar' | 'line'; xKey: string; series: { key: string; label: string }[] };
  totals?: Record<string, string | number>;
  sampleData: boolean;
}

export interface GlobalSearchResult {
  type: 'property' | 'booking' | 'customer' | 'lead' | 'ticket' | 'partner';
  id: ID;
  title: string;
  subtitle: string;
  link: string;
}
