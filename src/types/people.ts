import type { DocumentRef, ID, ISODate } from './common';

export type Role =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'OPERATIONS_MANAGER'
  | 'SALES_MANAGER'
  | 'SALES_EXECUTIVE'
  | 'CUSTOMER_SUPPORT'
  | 'FINANCE_MANAGER'
  | 'PROPERTY_MANAGER'
  | 'PARTNER_USER'
  | 'CUSTOMER';

export type UserStatus = 'ACTIVE' | 'INVITED' | 'DISABLED';

export interface User {
  id: ID;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  status: UserStatus;
  /** Set for PARTNER_USER — scopes data to this partner. */
  partnerId?: ID;
  /** Set for CUSTOMER. */
  customerId?: ID;
  /** Optional property scope for PROPERTY_MANAGER. */
  propertyIds?: ID[];
  lastLoginAt?: ISODate;
  createdAt: ISODate;
}

export interface UserInput {
  name: string;
  email: string;
  phone?: string;
  role: Role;
  status: UserStatus;
  partnerId?: ID;
  propertyIds?: ID[];
}

export type Occupation = 'STUDENT' | 'PROFESSIONAL' | 'OTHER';
export type CustomerSegment = 'B2C' | 'B2B';

export interface Customer {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  occupation: Occupation;
  organisation?: string;
  segment: CustomerSegment;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  documents: DocumentRef[];
  createdAt: ISODate;
}

export interface CustomerProfileInput {
  firstName: string;
  lastName: string;
  phone: string;
  occupation: Occupation;
  organisation?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

export interface AppNotification {
  id: ID;
  title: string;
  body: string;
  at: ISODate;
  read: boolean;
  link?: string;
}
