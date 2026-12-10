/**
 * Centralized namespaced Redis cache keys with explicit version prefix.
 */
export const CACHE_KEYS = {
  categoriesActive: 'am:v1:categories:active',
  greetingsActive: 'am:v1:greetings:active',
  eventsUpcoming: 'am:v1:events:upcoming',
  financePlans: 'am:v1:finance:plans',
  insurancePlansPublic: 'am:v1:insurance:plans:public',
} as const;
