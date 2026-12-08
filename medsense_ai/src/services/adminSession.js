export const ADMIN_KEY = 'medsense_admin_session';
export function readAdminSession() {
  try { return JSON.parse(sessionStorage.getItem(ADMIN_KEY) || 'null'); } catch { return null; }
}
export function adminToken() { return readAdminSession()?.token; }
