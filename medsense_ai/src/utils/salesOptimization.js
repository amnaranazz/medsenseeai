// Session 7C: presentation helpers for sales-optimization-v2. Never invents values: missing stays "—".

export const TREND_LABELS = {
  RISING: 'Rising',
  FALLING: 'Falling',
  STABLE: 'Stable',
  NEW_DEMAND: 'New demand',
  STOPPED: 'Stopped',
  NO_BASELINE: 'No baseline',
  NO_STORE_SALES: 'No store sales',
  INSUFFICIENT_DATA: 'Too few sales'
};

export const KIND_LABELS = {
  DATA_GAP: 'Data gap',
  STOCKOUT_WITH_RECENT_DEMAND: 'Stock-out with demand',
  LOW_STOCK_COVER: 'Low stock cover',
  EXPIRY_RISK: 'Expiry exposure',
  OVERSTOCK: 'Overstock',
  NO_SALES_WITH_STOCK: 'No sales, stock held',
  HIGH_RETURN_RATE: 'High returns',
  RISING_DEMAND: 'Rising demand',
  CROSS_SELL: 'Bought together',
  LAPSED_REPEAT_CUSTOMERS: 'Lapsed repeat customers',
  STOREFRONT_INTEREST_WITHOUT_STOCK: 'Storefront interest, no stock'
};

const finite = (value) => value !== null && value !== undefined && Number.isFinite(Number(value));

export function formatPKR(value) {
  return finite(value) ? `PKR ${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '—';
}

export function formatPct(value) {
  return finite(value) ? `${Number(value)}%` : '—';
}

export function formatValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  return typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(value);
}

export function benefitBadge(benefit) {
  const kind = benefit?.kind;
  const parts = [];
  if (finite(benefit?.value_pkr)) parts.push(formatPKR(benefit.value_pkr));
  if (finite(benefit?.units)) parts.push(`${formatValue(Number(benefit.units))} units`);
  return {
    label: kind === 'measured' ? 'Measured' : kind === 'estimate' ? 'Estimate' : 'No estimate',
    tone: kind === 'measured' ? 'measured' : kind === 'estimate' ? 'estimate' : 'none',
    value: parts.join(' · '),
    basis: benefit?.basis || ''
  };
}

export function kindTotalNote(report, kind) {
  const total = report?.recommendation_totals?.[kind];
  if (!total || total.count <= total.shown) return '';
  const value = finite(total.total_value_pkr) ? ` · ${formatPKR(total.total_value_pkr)} in total (${total.benefit_kind})` : '';
  return `Showing ${total.shown} of ${total.count}${value}`;
}

export function freshnessWarning(report) {
  const f = report?.freshness;
  if (!f) return '';
  if (!f.store_sales_in_period) {
    return f.latest_invoice_date
      ? `No sales recorded in the last ${report.period_days} days. Latest invoice: ${f.latest_invoice_date} (${f.days_since_latest_invoice} days ago).`
      : 'No sales are recorded in the analysed history.';
  }
  if (finite(f.days_since_latest_invoice) && f.days_since_latest_invoice > 14) {
    return `Latest recorded invoice is ${f.days_since_latest_invoice} days old; recent activity may be missing.`;
  }
  return '';
}

export function groupRecommendations(report) {
  const recs = Array.isArray(report?.recommendations) ? report.recommendations : [];
  const groups = new Map();
  for (const rec of recs) {
    if (!groups.has(rec.kind)) groups.set(rec.kind, []);
    groups.get(rec.kind).push(rec);
  }
  return [...groups.entries()].map(([kind, items]) => ({
    kind,
    label: KIND_LABELS[kind] || kind,
    note: kindTotalNote(report, kind),
    items
  }));
}
