/**
 * Mock Services REST API module.
 * Proposed endpoints:
 * - GET /api/services
 * - GET /api/services/:id
 */

import { requestJson } from './httpClient.js';
import {
  validateServicesResponse,
  validateServiceDetailResponse,
} from '../validators.js';

export async function fetchServices({ q = '', duration = 'all', sort = 'default', scenario = 'normal' } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) {
    params.set('q', q.trim());
  }
  if (duration && duration !== 'all') {
    params.set('duration', duration);
  }
  if (sort && sort !== 'default') {
    params.set('sort', sort);
  }
  if (scenario && scenario !== 'normal') {
    params.set('scenario', scenario);
  }

  const query = params.toString();
  const path = query ? `/services?${query}` : '/services';
  const { data, status } = await requestJson(path);
  const services = validateServicesResponse(data);
  return { services, raw: data, status, count: services.length };
}

export async function fetchServiceById(serviceId, scenario = 'normal') {
  const safeId = encodeURIComponent(String(serviceId || '').trim());
  const suffix = scenario && scenario !== 'normal' ? `?scenario=${encodeURIComponent(scenario)}` : '';
  const { data, status } = await requestJson(`/services/${safeId}${suffix}`);
  const service = validateServiceDetailResponse(data);
  return { service, raw: data, status };
}
