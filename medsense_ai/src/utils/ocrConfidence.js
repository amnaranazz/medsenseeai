// OCR confidence presentation. A missing confidence is NOT zero: `Number(null)` is 0, which used to show "0% - low
// confidence" for rows whose confidence was never reported. Three distinct states: unknown (null), a genuine 0, and a
// reported value. Display only: confidence never changes confirmation, strength correction or pharmacist review.

// Fraction 0..1 (as reported per OCR line) or null when unknown/invalid.
export function normalizeConfidence(value) {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 1) return null;
  return number;
}

// Percent 0..100 (as the pharmacist list reports the prescription average) or null when unknown/invalid.
export function normalizePercent(value) {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 100) return null;
  return number;
}

export const CONFIDENCE_UNAVAILABLE = 'Not available';

export function confidenceBadge(confidence) {
  const value = normalizeConfidence(confidence);

  if (value === null) {
    return { className: 'sf-badge-warning', text: CONFIDENCE_UNAVAILABLE, known: false };
  }
  if (value >= 0.9) return { className: 'sf-badge-success', text: `${Math.round(value * 100)}%`, known: true };
  if (value >= 0.7) return { className: 'sf-badge-warning', text: `${Math.round(value * 100)}% - review`, known: true };
  return { className: 'sf-badge-danger', text: `${Math.round(value * 100)}% - low confidence`, known: true };
}
