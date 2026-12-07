/** ISO-8601 date (yyyy-MM-dd) or date-time string as sent by the API. */
export type ISODate = string;
export type ID = string;
/** Amount in Indian Rupees (whole rupees). */
export type Money = number;

/** Spring Data style page envelope. */
export interface Page<T> {
  content: T[];
  page: number; // zero-based
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PageQuery {
  page?: number;
  size?: number;
  /** e.g. "createdAt,desc" */
  sort?: string;
  q?: string;
}

/** Error body the backend is expected to return (see docs/05-api-contract.md). */
export interface ApiErrorBody {
  timestamp: ISODate;
  status: number;
  error: string;
  code?: string;
  message: string;
  path?: string;
  fieldErrors?: { field: string; message: string }[];
}

export type StageStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED' | 'SKIPPED';

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  doneAt?: ISODate;
  doneBy?: string;
}

/** Progress of a single stage inside a process (onboarding, sales, ...). */
export interface StageProgress<K extends string = string> {
  stage: K;
  status: StageStatus;
  checklist: ChecklistItem[];
  startedAt?: ISODate;
  completedAt?: ISODate;
  completedBy?: string;
}

export type ActivityType = 'NOTE' | 'CALL' | 'EMAIL' | 'WHATSAPP' | 'MEETING' | 'VISIT' | 'STAGE_CHANGE' | 'STATUS_CHANGE' | 'DOCUMENT' | 'SYSTEM';

export interface Activity {
  id: ID;
  type: ActivityType;
  message: string;
  by: string;
  at: ISODate;
}

export type DocumentStatus = 'REQUIRED' | 'SUBMITTED' | 'VERIFIED' | 'REJECTED';

/** Metadata for a document stored by the backend. Files are never kept in browser storage. */
export interface DocumentRef {
  id: ID;
  name: string;
  category: string;
  status: DocumentStatus;
  uploadedAt?: ISODate;
  verifiedAt?: ISODate;
  verifiedBy?: string;
  /** Short-lived signed URL issued by the backend on request. */
  url?: string;
  note?: string;
}

export interface Address {
  line1: string;
  line2?: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  lat?: number;
  lng?: number;
}

export interface EmployeeRef {
  id: ID;
  name: string;
}
