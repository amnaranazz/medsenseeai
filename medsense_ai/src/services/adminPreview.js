// No session or role is created. This preview is unavailable in production builds.
export function isAdminPreview(search = window.location.search) {
  return import.meta.env.DEV && new URLSearchParams(search).get('preview') === '1';
}
