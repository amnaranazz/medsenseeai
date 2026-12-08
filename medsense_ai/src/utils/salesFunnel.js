// Session 7B: pure presentation helpers for the Sales Funnel report (storefront-funnel-report-v2).
// Nothing here invents values: a missing rate stays null and is shown as "—", a tracking gap is "no data", not 0.

export const FUNNEL_STAGE_LABELS = {
  product_viewed: 'Product Viewed',
  cart_item_added: 'Added to Cart',
  checkout_started: 'Checkout Started',
  order_created: 'Order Created',
  purchase_completed: 'Completed Purchase'
};

const toCount = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
};

const toRate = (value) => (
  value === null || value === undefined || !Number.isFinite(Number(value)) ? null : Number(value)
);

export function formatRate(value) {
  const rate = toRate(value);
  return rate === null ? '—' : `${rate}%`;
}

export function mapFunnelStages(report) {
  if (!Array.isArray(report?.stages)) {
    return [];
  }

  return report.stages.map((stage) => ({
    eventName: stage.event_name,
    label: FUNNEL_STAGE_LABELS[stage.event_name] || stage.event_name,
    events: toCount(stage.event_count),
    sessions: toCount(stage.sessions),
    recordedSessions: toCount(stage.recorded_sessions ?? stage.sessions),
    inferredSessions: toCount(stage.inferred_sessions),
    conversion: toRate(stage.conversion_from_previous_pct),
    dropoff: stage.dropoff_from_previous === null || stage.dropoff_from_previous === undefined
      ? null
      : toCount(stage.dropoff_from_previous),
    dropoffRate: toRate(stage.dropoff_from_previous_pct),
    cumulative: toRate(stage.cumulative_conversion_pct)
  }));
}

export function describeStage(row) {
  if (row.eventName === 'product_viewed') {
    return row.inferredSessions
      ? `Entry stage · ${row.inferredSessions} session(s) added to cart without a recorded product-page view`
      : 'Entry stage';
  }

  if (row.conversion === null) {
    return 'No previous-stage sessions available';
  }

  const parts = [`${row.conversion}% of previous stage`];

  if (row.dropoff) {
    parts.push(`${row.dropoff} dropped off (${formatRate(row.dropoffRate)})`);
  }

  if (row.inferredSessions) {
    parts.push(`${row.inferredSessions} inferred from a later stage`);
  }

  return parts.join(' · ');
}

export function funnelKpiTiles(report) {
  const k = report?.kpis;

  if (!k) {
    return [];
  }

  return [
    {
      key: 'abandonment',
      label: 'Cart abandonment',
      value: formatRate(k.cart_abandonment_pct),
      detail: `${toCount(k.abandoned_carts)} of ${toCount(k.mature_carts)} settled carts` +
        (k.open_carts ? ` · ${toCount(k.open_carts)} still open (<24 h)` : '') +
        (k.emptied_carts ? ` · ${toCount(k.emptied_carts)} emptied` : '')
    },
    {
      key: 'checkout',
      label: 'Checkout → order',
      value: formatRate(k.checkout_conversion_pct),
      detail: `${toCount(k.mature_checkout_sessions)} settled checkout session(s)`
    },
    {
      key: 'completion',
      label: 'Order completion',
      value: formatRate(k.order_completion_pct),
      detail: 'Completed ÷ (completed + cancelled + refunded)'
    },
    {
      key: 'completed',
      label: 'Completed purchases',
      value: String(toCount(k.completed_purchases)),
      detail: `${formatRate(k.purchase_conversion_pct)} of sessions · orders created ${formatRate(k.order_conversion_pct)}`
    }
  ];
}

export function orderOutcomeRows(report) {
  const o = report?.orders;

  if (!o) {
    return [];
  }

  return [
    ['Created', o.created_orders],
    ['Completed', o.completed],
    ['In progress', o.in_progress],
    ['Cancelled', o.cancelled],
    ['Refunded', o.refunded],
    ['Unknown', o.unknown]
  ].map(([label, value]) => ({ label, value: toCount(value) }));
}

export function outcomeSourceLabel(report) {
  return report?.orders?.outcome_source === 'authoritative_invoice'
    ? 'Order states verified against pharmacy invoices'
    : 'Order states from status telemetry only (refunds not verifiable)';
}

export function trendBars(report) {
  if (!Array.isArray(report?.trend)) {
    return [];
  }

  const max = Math.max(1, ...report.trend.map((point) => toCount(point.sessions)));

  return report.trend.map((point) => ({
    period: point.period_start,
    gap: Boolean(point.tracking_gap),
    sessions: point.tracking_gap ? null : toCount(point.sessions),
    completed: point.tracking_gap ? null : toCount(point.completed_sessions),
    height: point.tracking_gap ? 0 : Math.round((toCount(point.sessions) / max) * 100)
  }));
}

export function journeyRows(report) {
  if (!Array.isArray(report?.customer_journeys)) {
    return [];
  }

  return report.customer_journeys.map((row) => ({
    customerId: String(row.customer_id),
    sessions: toCount(row.sessions),
    views: toCount(row.product_views),
    cart: toCount(row.cart_additions),
    removals: toCount(row.cart_removals),
    checkouts: toCount(row.checkouts),
    orders: toCount(row.orders_created),
    completed: toCount(row.completed_purchases),
    inProgress: toCount(row.in_progress_orders),
    lost: toCount(row.cancelled_or_refunded_orders),
    consultations: row.consultations === null || row.consultations === undefined ? null : toCount(row.consultations),
    deepest: FUNNEL_STAGE_LABELS[row.deepest_stage] || '—',
    lastActivity: row.last_activity_at || null
  }));
}
