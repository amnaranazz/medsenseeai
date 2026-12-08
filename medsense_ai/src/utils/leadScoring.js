// Lead score presentation helpers. `lead_score` is 100 x the frozen model's 30-day repeat-purchase probability.
// No documented, calibrated threshold policy exists: the bands below are PROVISIONAL display bands and stay
// configurable here until the business approves a policy (then set `approved: true` and the approved cut-offs).
export const LEAD_BAND_POLICY = Object.freeze({
  approved: false,
  bands: Object.freeze([
    { min: 80, label: 'Very High', cls: 'tier-very-high' },
    { min: 60, label: 'High', cls: 'tier-high' },
    { min: 40, label: 'Medium', cls: 'tier-medium' },
    { min: 0, label: 'Low', cls: 'tier-low' },
  ]),
  highMin: 60,
});

export function isUsableScore(score, status) {
  return status === 'scored' && typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100;
}

export function getBand(score, status, policy = LEAD_BAND_POLICY) {
  if (status === 'model_unavailable') return { label: 'Model Unavailable', cls: 'tier-none' };
  if (!isUsableScore(score, status)) return { label: 'Not Scored', cls: 'tier-none' };
  return policy.bands.find((band) => score >= band.min) || policy.bands[policy.bands.length - 1];
}

export function getProvisionalBand(score, policy = LEAD_BAND_POLICY) {
  if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100) {
    return { label: 'Not Scored', cls: 'tier-none' };
  }
  return policy.bands.find((band) => score >= band.min) || policy.bands[policy.bands.length - 1];
}

export function getDisplayScore(scoring) {
  if (isUsableScore(scoring?.lead_score, scoring?.status)) {
    return {
      value: scoring.lead_score,
      kind: 'model',
      confidence: null,
      windowDays: null,
    };
  }

  const engagement = scoring?.provisional_engagement;
  const value = engagement?.index;
  if (
    scoring?.status === 'insufficient_data' &&
    engagement?.available === true &&
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  ) {
    return {
      value,
      kind: 'provisional',
      confidence: 'Low Confidence',
      windowDays: scoring.observation_window_days || engagement.window_days || 7,
    };
  }

  return null;
}

export function isHighBand(score, status, policy = LEAD_BAND_POLICY) {
  return isUsableScore(score, status) && score >= policy.highMin;
}

export function formatProbability(score) {
  return `${score.toFixed(1)}%`;
}

export function emptyStateLabel(status) {
  if (status === 'model_unavailable') return 'Scoring service unavailable';
  if (status === 'out_of_scope') return 'Not eligible for scoring';
  if (status === 'invalid_input') return 'Customer data could not be scored';
  return 'More purchase history needed';
}

// Customers under 60 days are never given a model score. They carry a deterministic, rule-based engagement index
// over a tenure-selected 7/14/30-day window (activity older than the window is excluded). It is NOT a probability
// and NOT calibrated; the dashboard labels it Low Confidence.
export function customerTypeLabel(scoring) {
  if (scoring?.customer_type === 'prior_purchaser') return 'Returning customer';
  if (scoring?.customer_type === 'first_time_visitor') return 'First-time visitor';
  return null;
}

export function shortHistoryNote(scoring) {
  if (!scoring || scoring.status === 'scored') return null;
  const kind = customerTypeLabel(scoring);
  const facts = scoring.observed_facts;
  const orders = facts && Number.isFinite(facts.order_count_total) ? `${facts.order_count_total} order(s) on record` : null;
  const prefix = [kind, orders].filter(Boolean).join(' \u00b7 ');
  if (scoring.history_tier === 'insufficient_history') {
    return { badge: 'INSUFFICIENT HISTORY (under 7 days)', text: prefix };
  }
  if (scoring.history_tier === 'provisional_limited_data') {
    const engagement = scoring.provisional_engagement;
    const days = Number.isFinite(scoring.observation_window_days) ? scoring.observation_window_days : null;
    const windowText = days ? `${days}-day observation window` : null;
    const index = engagement && engagement.available && Number.isFinite(engagement.index)
      ? `Engagement index ${engagement.index.toFixed(0)}/100 (rule-based, not a purchase probability)`
      : 'Engagement index unavailable: no observed activity in the window';
    return {
      badge: 'PROVISIONAL \u2014 LIMITED DATA',
      text: [windowText, prefix, index, 'Limited evidence: do not use as a prediction'].filter(Boolean).join(' \u00b7 '),
    };
  }
  return null;
}

// Observed vs imputed inputs of the frozen 28-feature model. Imputed values are synthetic-training medians, not observations.
export function featureCoverageNote(scoring) {
  const c = scoring?.feature_coverage;
  if (!scoring || scoring.status !== 'scored' || !c || !Number.isFinite(c.observed_count) || !Number.isFinite(c.imputed_count)) return null;
  return {
    text: `Observed ${c.observed_count} of ${c.total ?? 28} model inputs \u00b7 ${c.imputed_count} imputed (estimated inputs, not observed behaviour)`,
    caveat: 'Synthetic-development model: not validated on real customers.',
    customerType: customerTypeLabel(scoring),
  };
}

// Session 7A: what the output is, the follow-up priority and its basis, an exact explanation and an honest confidence
// note, all supplied by the lead runtime. The priority for scored rows comes from the model's validation-selected
// technical threshold (not from the display bands above); provisional and fact-only rows are never prioritised as ML.
const FOLLOW_UP_LABELS = Object.freeze({
  PRIORITY: 'Follow up first',
  ROUTINE: 'Routine follow-up',
  PROVISIONAL_LOW_EVIDENCE: 'Provisional \u2014 review manually',
  NOT_PRIORITISED: 'Not prioritised',
  UNAVAILABLE: 'No recommendation available',
});
const OUTPUT_KIND_LABELS = Object.freeze({
  ML_PROBABILITY: 'Model probability',
  PROVISIONAL_INDEX: 'Provisional engagement index \u2014 not a probability',
  FACTS_ONLY: 'Observed facts only',
  NONE: 'No output',
});

export function followUpNote(scoring) {
  if (!scoring || !FOLLOW_UP_LABELS[scoring.follow_up_priority]) return null;
  const inProgress = scoring.observed_facts?.order_count_in_progress;
  return {
    priority: scoring.follow_up_priority,
    label: FOLLOW_UP_LABELS[scoring.follow_up_priority],
    kind: OUTPUT_KIND_LABELS[scoring.output_kind] || null,
    basis: scoring.follow_up_basis || null,
    explanation: scoring.explanation?.summary || null,
    confidence: scoring.confidence_note || null,
    inProgress: Number.isFinite(inProgress) && inProgress > 0
      ? `${inProgress} order(s) in progress (not yet counted as completed purchases)`
      : null,
  };
}
