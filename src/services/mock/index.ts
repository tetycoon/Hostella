import type { Services } from '../contracts';
import { authMock } from './auth.mock';
import { bookingsMock } from './bookings.mock';
import { customersMock } from './customers.mock';
import { leadsMock } from './leads.mock';
import { onboardingMock } from './onboarding.mock';
import { partnerOnboardingMock } from './partnerOnboarding.mock';
import { partnersMock } from './partners.mock';
import { paymentsMock } from './payments.mock';
import { propertiesMock } from './properties.mock';
import { reportsMock } from './reports.mock';
import { ticketsMock } from './tickets.mock';
import { notificationsMock, publicMock, usersMock } from './users.mock';

export const mockServices: Services = {
  auth: authMock,
  properties: propertiesMock,
  customers: customersMock,
  bookings: bookingsMock,
  payments: paymentsMock,
  partnerOnboarding: partnerOnboardingMock,
  sales: leadsMock,
  onboarding: onboardingMock,
  tickets: ticketsMock,
  partners: partnersMock,
  reports: reportsMock,
  users: usersMock,
  notifications: notificationsMock,
  public: publicMock,
};
