// View model for the three-tier medicine recommendation response (backend Session 2A). Pure: no React, no network.
// Only Tier 1 is selectable. Tier 2 (related combinations) and Tier 3 (informational overlaps) are never substitutes.
export const NOT_A_SUBSTITUTE = 'NOT A SUBSTITUTE';

export const OVERLAP_LABELS = Object.freeze({
  SAME_INGREDIENTS_ATTRIBUTES_UNVERIFIED: 'Same ingredients - strength or form could not be verified',
  SAME_INGREDIENTS_DIFFERENT_ATTRIBUTES: 'Same ingredients - declared strength, form or variant differs',
  SAME_ACTIVE_MOIETY_DIFFERENT_SALT_FORM: 'Same active ingredient in a different salt form',
  COMPONENT_OF_SOURCE: "Contains only part of this medicine's ingredients",
  PARTIAL_OVERLAP: 'Shares some ingredients',
});

export const COMPATIBILITY_REASON_LABELS = Object.freeze({
  STRENGTH_UNDECLARED: 'strength not recorded',
  NAME_NUMBERS_DIFFER: 'numbers in the product name differ',
  FORM_UNKNOWN: 'dosage form not recorded',
  SALT_FORM_UNDECLARED: 'salt form not recorded on one product',
  STRENGTH_DIFFERS: 'declared strength differs',
  FORM_DIFFERS: 'dosage form differs',
  VARIANT_DIFFERS: 'product variant differs (for example SR, Forte, Junior)',
  RX_FLAG_DIFFERS: 'prescription status differs',
  RXNORM_NAME_CONFLICT: 'ingredient names linked for information only (RxNorm lists them separately)',
});

// Tier 3 items with a DECLARED difference are "differs", everything else is "not verified".
export function reasonPrefix(overlapType) {
  return overlapType === 'SAME_INGREDIENTS_DIFFERENT_ATTRIBUTES' ? 'differs' : 'not verified';
}

const list = (value) => (Array.isArray(value) ? value : []);

export function overlapLabel(type) {
  return OVERLAP_LABELS[type] || 'Partial ingredient overlap';
}

export function compatibilityReasonText(reasons) {
  return list(reasons)
    .map((reason) => COMPATIBILITY_REASON_LABELS[reason] || String(reason).toLowerCase().replace(/_/g, ' '))
    .join('; ');
}

export function buildTierView(result) {
  const sameSalt = result?.match_basis === 'SAME_SALT';
  const selectable = sameSalt ? list(result?.recommendations) : [];
  const related = sameSalt ? list(result?.relatedCombinations) : [];
  const informational = sameSalt ? list(result?.informationalOverlaps) : [];
  const unsupported = result?.status === 'SOURCE_IDENTITY_UNAVAILABLE';
  const others = related.length + informational.length;

  let emptyMessage = null;
  if (selectable.length === 0) {
    if (unsupported) {
      emptyMessage = result?.noMatchReason?.message
        || 'This product has no specific ingredient on record, so no alternatives can be suggested. Ask a pharmacist.';
    } else if (result?.match_basis === 'SAME_GENERIC') {
      emptyMessage = 'This product is identified by generic name only, so no alternative is offered for selection. Ask a pharmacist.';
    } else {
      emptyMessage = result?.noMatchReason?.message
        || 'No verified same-composition product is currently available.';
    }
    if (others > 0) emptyMessage += ' Related medicines are listed below for information only.';
  }

  return { selectable, related, informational, emptyMessage, unsupported, hasAnything: selectable.length + others > 0 };
}
