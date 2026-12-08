import axios from 'axios';
import { readCustomerAuth } from './customerAuthSession';

async function request(method, path = '', data) {
  const token = readCustomerAuth()?.token;
  if (!token) throw new Error('Please sign in to manage subscriptions.');
  try {
    const response = await axios({ method, url: `/api/subscriptions${path}`, data,
      headers: { Authorization: `Bearer ${token}` }, timeout: 90000 });
    return response.data.data;
  } catch (error) { throw new Error(error.response?.data?.message || 'Could not complete the subscription request. Please try again.'); }
}
const INVALID_RESPONSE = 'Subscription information is unavailable right now. Please try again later.';
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

// A malformed body must never crash the page, look like an active subscription or enable payment.
export async function getSubscriptionConfig() {
  const data = await request('GET', '/config');
  if (!isObject(data) || typeof data.enabled !== 'boolean' || !Array.isArray(data.plans)) throw new Error(INVALID_RESPONSE);
  const plans = data.plans.filter(plan => isObject(plan) && typeof plan.interval === 'string' && plan.interval);
  if (data.plans.length && !plans.length) throw new Error(INVALID_RESPONSE);
  return {
    ...data,
    enabled: data.enabled && plans.length > 0,
    plans,
    unavailable: Array.isArray(data.unavailable) ? data.unavailable.filter(isObject) : [],
  };
}
export async function getSubscriptions() {
  const data = await request('GET');
  if (!isObject(data) || !Array.isArray(data.subscriptions) || !Array.isArray(data.payments)) throw new Error(INVALID_RESPONSE);
  return { ...data, subscriptions: data.subscriptions.filter(isObject), payments: data.payments.filter(isObject) };
}
export const createSubscription = interval => request('POST', '', { interval });
export const refreshSubscription = id => request('POST', `/${id}/refresh`);
export const cancelSubscription = id => request('POST', `/${id}/cancel`);
export const linkSubscriptionRefill = (id, reminder, days) => request('POST', `/${id}/refills/${reminder}`, { recurrence_days: days });
export const unlinkSubscriptionRefill = reminder => request('DELETE', `/refills/${reminder}`);

export function safePayPalApprovalURL(value, environment) {
  const url = new URL(value);
  const expectedHost = environment === 'sandbox' ? 'www.sandbox.paypal.com' : 'www.paypal.com';
  if (url.protocol !== 'https:' || url.hostname !== expectedHost || url.port || url.username || url.password) {
    throw new Error('Invalid PayPal approval link. Please refresh and try again.');
  }
  return url.href;
}
