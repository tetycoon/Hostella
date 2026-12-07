import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { PropertyQuery } from '@/types';

export const useProperties = (query: PropertyQuery, enabled = true) =>
  useQuery({ queryKey: [...qk.properties, 'list', query], queryFn: () => api.properties.list(query), placeholderData: keepPreviousData, enabled });

export const useProperty = (idOrSlug?: string) =>
  useQuery({ queryKey: [...qk.properties, 'detail', idOrSlug], queryFn: () => api.properties.get(idOrSlug!), enabled: !!idOrSlug });

export const useLocations = () => useQuery({ queryKey: qk.locations, queryFn: () => api.properties.locations(), staleTime: 5 * 60_000 });

export const useAvailability = (propertyId?: string, moveInDate?: string) =>
  useQuery({ queryKey: [...qk.properties, 'availability', propertyId, moveInDate], queryFn: () => api.properties.availability(propertyId!, moveInDate), enabled: !!propertyId });

export const usePropertyPerformance = (propertyId?: string) =>
  useQuery({ queryKey: [...qk.properties, 'performance', propertyId], queryFn: () => api.properties.performance(propertyId!), enabled: !!propertyId });
