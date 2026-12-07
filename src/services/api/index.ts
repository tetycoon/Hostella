import type { Services } from '../contracts';
import { authApi } from './auth.api';
import { bookingsApi } from './bookings.api';
import { customersApi } from './customers.api';
import { leadsApi } from './leads.api';
import { notificationsApi, publicApi } from './notifications.api';
import { onboardingApi } from './onboarding.api';
import { partnerOnboardingApi } from './partnerOnboarding.api';
import { partnersApi } from './partners.api';
import { paymentsApi } from './payments.api';
import { propertiesApi } from './properties.api';
import { reportsApi } from './reports.api';
import { ticketsApi } from './tickets.api';
import { usersApi } from './users.api';

export const restServices: Services = {
  auth: authApi,
  properties: propertiesApi,
  customers: customersApi,
  bookings: bookingsApi,
  payments: paymentsApi,
  partnerOnboarding: partnerOnboardingApi,
  sales: leadsApi,
  onboarding: onboardingApi,
  tickets: ticketsApi,
  partners: partnersApi,
  reports: reportsApi,
  users: usersApi,
  notifications: notificationsApi,
  public: publicApi,
};
