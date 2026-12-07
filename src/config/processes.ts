/**
 * Process definitions transcribed from the Service Architecture deck
 * ("What We Need at Each Stage" tables). These drive stage trackers,
 * checklists and required documents across the admin dashboard.
 *
 * `proposed: true` marks checkpoint text NOT taken from the deck (see PD-03).
 */
import type {
  CrmStage,
  CustomerOnboardingStage,
  PartnerOnboardingStage,
  PartnerRelationshipStage,
  SalesStage,
} from '@/types';

export interface StageDefinition<K extends string> {
  key: K;
  label: string;
  tools: string[];
  checkpoint: string;
  /** Checklist items created for each record entering this stage. */
  checklist: string[];
  proposed?: boolean;
}

export interface ProcessDefinition<K extends string> {
  key: string;
  name: string;
  purpose: string;
  kind: 'Process' | 'Funnel' | 'Life Cycle';
  stages: StageDefinition<K>[];
}

export const partnerOnboardingProcess: ProcessDefinition<PartnerOnboardingStage> = {
  key: 'partner-onboarding',
  name: 'Partner Onboarding',
  purpose: 'Acquire Supply',
  kind: 'Process',
  stages: [
    { key: 'IDENTIFY', label: 'Identify', tools: ['Partner Lead Sheet', 'CRM'], checkpoint: 'Source, location, property type, initial fit', checklist: ['Lead source recorded', 'Location captured', 'Property type captured', 'Initial fit assessed'] },
    { key: 'CONNECT', label: 'Connect', tools: ['Introduction Script', 'Partner Pitch'], checkpoint: 'Contact made, interest established, decision-maker identified', checklist: ['Contact made', 'Interest established', 'Decision-maker identified'] },
    { key: 'QUALIFY', label: 'Qualify', tools: ['Partner Qualification Form'], checkpoint: 'Basic commercial + property + operator criteria passed', checklist: ['Commercial criteria passed', 'Property criteria passed', 'Operator criteria passed'] },
    { key: 'EVALUATE', label: 'Evaluate', tools: ['Property Assessment Checklist'], checkpoint: 'Physical quality, amenities, location, safety, reputation, operations', checklist: ['Physical quality', 'Amenities', 'Location', 'Safety', 'Reputation', 'Operations'] },
    { key: 'COMMERCIALS', label: 'Commercials', tools: ['Commercial Proposal', 'Rate Sheet'], checkpoint: 'Commission, pricing, payment terms, responsibilities agreed', checklist: ['Commission agreed', 'Pricing agreed', 'Payment terms agreed', 'Responsibilities agreed'] },
    { key: 'AGREEMENT', label: 'Agreement', tools: ['Partner Agreement', 'Terms & Conditions'], checkpoint: 'Legal/commercial terms signed and approved', checklist: ['Agreement shared', 'Agreement signed', 'Agreement approved internally'] },
    { key: 'ONBOARD', label: 'Onboard', tools: ['Property Form', 'Checklist', 'SOP'], checkpoint: 'All required property, pricing, availability and operational information collected', checklist: ['Property information collected', 'Pricing collected', 'Availability collected', 'Operational information collected'] },
    { key: 'SALES_READY', label: 'Sales Ready', tools: ['Sales-Ready Checklist', 'Property Master'], checkpoint: 'Information verified, photos approved, pricing/availability confirmed, sales team briefed', checklist: ['Information verified', 'Photos approved', 'Pricing/availability confirmed', 'Sales team briefed'] },
  ],
};

export const salesProcess: ProcessDefinition<SalesStage> = {
  key: 'sales',
  name: 'Sales Funnel',
  purpose: 'Acquire Customer',
  kind: 'Funnel',
  stages: [
    { key: 'LEAD_GENERATION', label: 'Lead Generation', tools: ['Lead Sources', 'Lead Capture Form', 'CRM'], checkpoint: 'Capture every enquiry with source, contact details and basic requirement', checklist: ['Source captured', 'Contact details captured', 'Basic requirement captured'] },
    { key: 'QUALIFY', label: 'Qualify', tools: ['Customer Requirement Form', 'Qualification Script'], checkpoint: 'Budget, location, move-in date, sharing, preferences, etc.', checklist: ['Budget', 'Location', 'Move-in date', 'Sharing', 'Preferences'] },
    { key: 'MATCH', label: 'Match', tools: ['Property Database', 'Matching Criteria'], checkpoint: 'Identify suitable properties based on customer requirements', checklist: ['Suitable properties identified'] },
    { key: 'PRESENT', label: 'Present', tools: ['Property Presentation Template', 'WhatsApp Format'], checkpoint: 'Present relevant options clearly — pricing, photos, amenities, rules, location', checklist: ['Pricing shared', 'Photos shared', 'Amenities shared', 'Rules shared', 'Location shared'] },
    { key: 'VISIT', label: 'Visit', tools: ['Visit Scheduling', 'Visit Checklist'], checkpoint: 'Confirm visit, coordinate with property and capture customer response', checklist: ['Visit confirmed', 'Property coordinated', 'Customer response captured'] },
    { key: 'FOLLOW_UP', label: 'Follow-up', tools: ['Follow-up Schedule', 'CRM Tasks', 'Scripts'], checkpoint: 'Structured follow-up based on customer status and objections', checklist: ['Follow-up scheduled', 'Objections recorded'] },
    { key: 'BOOKING', label: 'Booking', tools: ['Booking Form', 'Booking Confirmation'], checkpoint: 'Confirm selected property, room/bed, price, move-in date and terms', checklist: ['Property selected', 'Room/bed selected', 'Price confirmed', 'Move-in date confirmed', 'Terms confirmed'] },
    { key: 'PAYMENT', label: 'Payment', tools: ['Payment Link', 'Payment Record', 'Receipt'], checkpoint: 'Verify payment and required deposit/advance', checklist: ['Payment verified', 'Deposit/advance verified'] },
    { key: 'CONFIRMATION', label: 'Confirmation', tools: ['Booking Confirmation', 'Handover to Onboarding'], checkpoint: 'Final confirmation and transfer customer to the Customer Onboarding process', checklist: ['Booking confirmed', 'Handed over to Customer Onboarding'] },
  ],
};

export const customerOnboardingProcess: ProcessDefinition<CustomerOnboardingStage> = {
  key: 'customer-onboarding',
  name: 'Customer Onboarding',
  purpose: 'Onboard Customer',
  kind: 'Process',
  stages: [
    { key: 'BOOKING', label: 'Booking', tools: ['Booking Form', 'Booking Record'], checkpoint: 'Confirm property, room/bed, price, move-in date and booking terms', checklist: ['Property confirmed', 'Room/bed confirmed', 'Price confirmed', 'Move-in date confirmed', 'Booking terms confirmed'] },
    { key: 'ALLOCATION', label: 'Allocation', tools: ['Bed / Room Allocation Sheet'], checkpoint: 'Confirm exact room/bed and availability with the partner', checklist: ['Exact room/bed confirmed', 'Availability confirmed with partner'] },
    { key: 'PAYMENT', label: 'Payment', tools: ['Payment Link', 'Payment Record', 'Receipt'], checkpoint: 'Verify advance, deposit and other required payments', checklist: ['Advance verified', 'Deposit verified', 'Other required payments verified'] },
    { key: 'DOCUMENTATION', label: 'Documentation', tools: ['KYC Checklist', 'Agreement', 'Document Folder'], checkpoint: 'All required customer and property documents collected and verified', checklist: ['Customer KYC collected', 'Customer KYC verified', 'Agreement signed'] },
    { key: 'PREPARATION', label: 'Preparation', tools: ['Move-in Checklist', 'Welcome Information'], checkpoint: 'Prepare room/bed, access, keys, Wi-Fi, instructions and required information', checklist: ['Room/bed prepared', 'Access & keys ready', 'Wi-Fi details ready', 'Instructions shared'] },
    { key: 'CHECK_IN', label: 'Check-in', tools: ['Check-in Form', 'Handover Checklist'], checkpoint: 'Verify arrival, identity, allocation and physical handover', checklist: ['Arrival verified', 'Identity verified', 'Allocation verified', 'Physical handover done'] },
    { key: 'ORIENTATION', label: 'Orientation', tools: ['Welcome Guide', 'Property Orientation Checklist'], checkpoint: 'Explain rules, facilities, access, Wi-Fi, food, laundry, and maintenance', checklist: ['Rules explained', 'Facilities explained', 'Access explained', 'Wi-Fi explained', 'Food explained', 'Laundry explained', 'Maintenance process explained'] },
    { key: 'REVIEW', label: 'Review', tools: ['Post Check-in Review', 'Feedback Form'], checkpoint: 'Confirm everything is working, identify immediate issues and ensure the customer is settled', checklist: ['Everything working', 'Immediate issues identified', 'Customer settled', 'Feedback collected'] },
  ],
};

/** Stage names and tools from the deck; checkpoints are proposed (PD-03). */
export const customerRelationshipProcess: ProcessDefinition<CrmStage> = {
  key: 'customer-relationship',
  name: 'Customer Relationship',
  purpose: 'Serve Customer',
  kind: 'Life Cycle',
  stages: [
    { key: 'REQUEST', label: 'Request / Issue', tools: ['Support Channel', 'Ticket Form', 'CRM'], checkpoint: 'Request logged with customer, property, category and priority', checklist: ['Ticket logged', 'Category set', 'Priority set'], proposed: true },
    { key: 'UNDERSTAND', label: 'Understand', tools: ['Customer Interaction Form', 'Issue Classification'], checkpoint: 'Issue understood and classified with the customer', checklist: ['Customer contacted', 'Issue classified'], proposed: true },
    { key: 'ASSIGN', label: 'Assign', tools: ['Ticketing System', 'Responsibility Matrix'], checkpoint: 'Owner assigned according to the responsibility matrix', checklist: ['Owner assigned'], proposed: true },
    { key: 'COORDINATE', label: 'Coordinate', tools: ['Escalation Matrix', 'Partner Contact List'], checkpoint: 'Property team / partner engaged; escalated where required', checklist: ['Property/partner informed', 'Escalation checked'], proposed: true },
    { key: 'RESOLVE', label: 'Resolve', tools: ['Resolution SOP', 'Escalation SOP'], checkpoint: 'Corrective action completed as per SOP', checklist: ['Action completed', 'Resolution notes recorded'], proposed: true },
    { key: 'CONFIRM', label: 'Confirm', tools: ['Resolution Confirmation', 'Customer Communication'], checkpoint: 'Customer confirms the issue is resolved', checklist: ['Customer confirmation received'], proposed: true },
    { key: 'FEEDBACK', label: 'Feedback', tools: ['Feedback Form', 'CSAT', 'Review Process'], checkpoint: 'Feedback / CSAT captured', checklist: ['Feedback requested', 'CSAT recorded'], proposed: true },
    { key: 'RETAIN', label: 'Retain', tools: ['Relationship / Renewal Tracker'], checkpoint: 'Identify renewal opportunities, dissatisfaction risks and referral opportunities', checklist: ['Renewal opportunity reviewed', 'Dissatisfaction risk reviewed', 'Referral opportunity reviewed'] },
  ],
};

export const partnerRelationshipProcess: ProcessDefinition<PartnerRelationshipStage> = {
  key: 'partner-relationship',
  name: 'Partner Relationship',
  purpose: 'Manage Supplier',
  kind: 'Life Cycle',
  stages: [
    { key: 'ACTIVE_PARTNER', label: 'Active Partner', tools: ['Partner Profile', 'Partner Agreement'], checkpoint: 'Confirm partnership is active, contacts are established and responsibilities are clear', checklist: ['Partnership active', 'Contacts established', 'Responsibilities clear'] },
    { key: 'AVAILABILITY', label: 'Availability', tools: ['Availability Tracker', 'Property Update Form'], checkpoint: 'Collect and verify current bed availability, pricing and move-in availability', checklist: ['Bed availability verified', 'Pricing verified', 'Move-in availability verified'] },
    { key: 'BOOKINGS', label: 'Bookings', tools: ['Booking Tracker', 'Booking Confirmation'], checkpoint: 'Coordinate confirmed bookings and ensure partner acknowledgement', checklist: ['Bookings coordinated', 'Partner acknowledgement received'] },
    { key: 'PAYMENTS', label: 'Payments', tools: ['Payment Tracker', 'Commission Statement'], checkpoint: 'Track collections, partner payments, commissions and outstanding amounts', checklist: ['Collections tracked', 'Partner payments tracked', 'Commissions tracked', 'Outstanding amounts tracked'] },
    { key: 'PERFORMANCE', label: 'Performance', tools: ['Partner Performance Dashboard'], checkpoint: 'Monitor occupancy, bookings, response time, customer feedback and service quality', checklist: ['Occupancy reviewed', 'Bookings reviewed', 'Response time reviewed', 'Feedback reviewed', 'Service quality reviewed'] },
    { key: 'ESCALATIONS', label: 'Escalations', tools: ['Escalation Matrix', 'Issue Log'], checkpoint: 'Identify issues requiring partner intervention and assign priority / ownership', checklist: ['Issues identified', 'Priority/ownership assigned'] },
    { key: 'RESOLUTIONS', label: 'Resolutions', tools: ['Resolution Tracker', 'Partner Communication Log'], checkpoint: 'Coordinate corrective action and confirm that the issue has been resolved', checklist: ['Corrective action coordinated', 'Resolution confirmed'] },
    { key: 'REVIEW', label: 'Review', tools: ['Partner Review Form', 'Performance Report'], checkpoint: 'Review overall performance, issues, feedback, commercials and opportunities', checklist: ['Performance reviewed', 'Issues reviewed', 'Commercials reviewed', 'Opportunities reviewed'] },
    { key: 'RENEW_EXPAND', label: 'Renew / Expand', tools: ['Renewal Tracker', 'Expansion Proposal'], checkpoint: 'Renew the partnership, renegotiate terms, add properties or increase the scope of partnership', checklist: ['Renewal decision', 'Terms renegotiated (if needed)', 'Expansion opportunities assessed'] },
  ],
};

export function stageLabel<K extends string>(process: ProcessDefinition<K>, key: K): string {
  return process.stages.find((s) => s.key === key)?.label ?? key;
}

export function stageIndex<K extends string>(process: ProcessDefinition<K>, key: K): number {
  return process.stages.findIndex((s) => s.key === key);
}
