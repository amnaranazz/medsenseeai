// Session 7C: explainable Sales Optimization intelligence (action, why, evidence, benefit kind, confidence, limits).
import React from 'react';
import {
  TREND_LABELS, benefitBadge, formatPKR, formatPct, formatValue, freshnessWarning, groupRecommendations
} from '../../utils/salesOptimization';

const card = { background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: '1.25rem', marginTop: '1rem' };
const h3 = { margin: '0 0 0.75rem', fontSize: '0.9rem', fontWeight: 700, color: 'var(--navy)' };
const muted = { margin: 0, fontSize: '0.7rem', color: '#64748b', lineHeight: 1.5 };
const th = { padding: '0.5rem 0.6rem', fontSize: '0.68rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', textAlign: 'left' };
const td = { padding: '0.5rem 0.6rem', fontSize: '0.78rem', borderBottom: '1px solid #f1f5f9' };
const chip = { background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 100, padding: '2px 7px', color: '#475569', fontSize: '0.66rem' };
const toneColor = { measured: ['#ecfdf5', '#047857'], estimate: ['#fffbeb', '#b45309'], none: ['#f1f5f9', '#475569'] };
const priorityColor = { high: '#dc2626', medium: '#f59e0b', low: '#2563eb' };

function Tile({ label, value, note }) {
  return (
    <div style={{ background: '#f8fafc', borderRadius: 10, padding: '0.7rem 0.8rem' }}>
      <span style={{ display: 'block', fontSize: '0.7rem', color: '#64748b' }}>{label}</span>
      <strong style={{ fontSize: '1.05rem', color: 'var(--navy)' }}>{value}</strong>
      {note && <span style={{ display: 'block', ...muted }}>{note}</span>}
    </div>
  );
}

function RecommendationItem({ rec }) {
  const badge = benefitBadge(rec.benefit);
  const [bg, fg] = toneColor[badge.tone];
  return (
    <div style={{ display: 'flex', gap: '0.75rem', padding: '0.7rem 0', borderBottom: '1px solid #f1f5f9' }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: priorityColor[rec.priority] || '#94a3b8', marginTop: 6, flexShrink: 0 }} />
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: 600, color: 'var(--navy)' }}>{rec.title}</p>
        <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#334155' }}><strong>Action:</strong> {rec.action}</p>
        <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#64748b' }}><strong>Why:</strong> {rec.why}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.4rem' }}>
          {Object.entries(rec.evidence || {}).map(([key, value]) => (
            <span key={key} style={chip}>{key.replaceAll('_', ' ')}: <strong>{formatValue(value)}</strong></span>
          ))}
        </div>
        <p style={{ margin: '0.4rem 0 0', fontSize: '0.7rem', color: '#475569' }}>
          <span style={{ background: bg, color: fg, borderRadius: 6, padding: '1px 6px', fontWeight: 600, marginRight: 6 }}>{badge.label}</span>
          {badge.value && <strong style={{ marginRight: 6 }}>{badge.value}</strong>}
          {badge.basis}
          <span style={{ marginLeft: 6, color: '#94a3b8' }}>· Confidence: {rec.confidence}</span>
        </p>
        {Array.isArray(rec.limitations) && rec.limitations.length > 0 && (
          <ul style={{ ...muted, margin: '0.3rem 0 0', paddingLeft: '1rem' }}>
            {rec.limitations.map((text) => <li key={text}>{text}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function SalesIntelligencePanel({ report, error, loading }) {
  if (loading) {
    return <div style={card}><p style={muted}>Computing sales intelligence…</p></div>;
  }
  if (error) {
    return <div style={card} role="status"><p style={{ ...muted, color: '#9a3412' }}>{error}</p></div>;
  }
  if (!report) return null;

  const warning = freshnessWarning(report);
  const revenue = report.revenue || {};
  const customers = report.customers || {};
  const crossSell = report.cross_sell || {};
  const trends = Array.isArray(report.trends) ? report.trends : [];
  const groups = groupRecommendations(report);
  const funnel = report.funnel;

  return (
    <div data-testid="sales-intelligence">
      {warning && (
        <div role="alert" style={{ ...card, background: '#fff7ed', borderColor: '#fed7aa', color: '#9a3412', fontSize: '0.8rem' }}>
          {warning} Period comparisons and silence-based flags are not read as zero demand.
        </div>
      )}

      <div style={card}>
        <h3 style={h3}>Sales Intelligence</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.6rem' }}>
          <Tile label="Net line sales" value={formatPKR(revenue.net_line_sales)} note={`Returns ${formatPKR(revenue.returned_value)}`} />
          <Tile label="Net sales per invoice" value={formatPKR(revenue.avg_net_sales_per_invoice)} />
          <Tile label="Top 20% of products" value={formatPct(revenue.top_20pct_products_revenue_share_pct)} note="share of net line sales" />
          <Tile label="Multi-product invoices" value={formatPct(customers.multi_product_invoice_share_pct)} note={`avg ${formatValue(customers.avg_products_per_invoice)} products`} />
          <Tile label="Repeat customers" value={formatPct(customers.repeat_rate_pct)} note={`${customers.repeat_customers_in_period ?? 0} of ${customers.identified_customers ?? 0} identified`} />
          <Tile label="Walk-in invoices" value={formatPct(customers.walk_in_invoice_share_pct)} />
        </div>
      </div>

      <div style={card}>
        <h3 style={h3}>Recommended actions</h3>
        {groups.length === 0 ? (
          <p style={muted}>No action met the evidence rules for this period.</p>
        ) : groups.map((group) => (
          <div key={group.kind} style={{ marginBottom: '0.75rem' }}>
            <p style={{ margin: '0.5rem 0 0', fontSize: '0.72rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
              {group.label} {group.note && <span style={{ fontWeight: 400, textTransform: 'none', color: '#94a3b8' }}>· {group.note}</span>}
            </p>
            {group.items.map((rec) => <RecommendationItem key={`${rec.kind}-${rec.product_ids.join('-')}-${rec.customer_ids.join('-')}`} rec={rec} />)}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
        <div style={{ ...card, overflowX: 'auto' }}>
          <h3 style={h3}>Demand trends (net units vs previous period)</h3>
          {!report.freshness?.previous_period_baseline && (
            <p style={{ ...muted, marginBottom: 8 }}>The previous period is not covered by the records, so no rise or fall is claimed.</p>
          )}
          {trends.length === 0 ? <p style={muted}>No product has enough sales for a trend.</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Medicine', 'Units', 'Prev.', 'Trend', 'Cover (days)', 'Stock'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {trends.slice(0, 12).map((row) => (
                  <tr key={row.product_id}>
                    <td style={td}>{row.title}{!row.purchasable && <span style={{ color: '#dc2626', fontSize: '0.66rem' }}> · not purchasable</span>}</td>
                    <td style={td}>{row.net_units}</td>
                    <td style={td}>{row.previous_net_units}</td>
                    <td style={td}>{TREND_LABELS[row.trend] || row.trend}</td>
                    <td style={td}>{formatValue(row.days_of_cover)}</td>
                    <td style={td}>{row.sellable_stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ ...card, overflowX: 'auto' }}>
          <h3 style={h3}>Bought together</h3>
          <p style={{ ...muted, marginBottom: 8 }}>
            {crossSell.total_baskets ?? 0} baskets, {crossSell.multi_product_baskets ?? 0} with 2+ products. {crossSell.rule}
          </p>
          {(crossSell.rules || []).length === 0 ? (
            <p style={muted}>{crossSell.status === 'INSUFFICIENT_BASKETS' ? 'Too few baskets to identify pairs.' : 'No pair meets the support rule yet.'}</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['When bought', 'Also bought', 'Baskets', 'Confidence', 'Lift'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {crossSell.rules.map((rule) => (
                  <tr key={`${rule.if_product_id}-${rule.then_product_id}`}>
                    <td style={td}>{rule.if_title}</td>
                    <td style={td}>
                      {rule.then_title}
                      {!rule.then_purchasable && <span style={{ color: '#dc2626', fontSize: '0.66rem' }}> · unavailable</span>}
                      {rule.then_requires_rx && <span style={{ color: '#7c3aed', fontSize: '0.66rem' }}> · Rx</span>}
                    </td>
                    <td style={td}>{rule.baskets_together}</td>
                    <td style={td}>{formatPct(rule.confidence_pct)}</td>
                    <td style={td}>{rule.lift}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p style={{ ...muted, marginTop: 6 }}>Co-purchase history only; never a substitution. Interaction checks and pharmacist gates still apply.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
        <div style={{ ...card, overflowX: 'auto' }}>
          <h3 style={h3}>Lapsed repeat customers ({customers.lapsed_repeat_customer_count ?? 0})</h3>
          {(customers.lapsed_repeat_customers || []).length === 0 ? <p style={muted}>None by the overdue rule.</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Customer', 'Purchases', 'Usual gap', 'Days since', 'Lead follow-up'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {customers.lapsed_repeat_customers.map((row) => (
                  <tr key={row.customer_id}>
                    <td style={td}>#{row.customer_id}</td>
                    <td style={td}>{row.purchases}</td>
                    <td style={td}>{row.median_gap_days} d</td>
                    <td style={td}>{row.days_since_last}</td>
                    <td style={td}>{row.lead_follow_up_priority || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p style={{ ...muted, marginTop: 6 }}>
            Lead Scoring: {customers.lead_status === 'available' ? 'follow-up priority shown (most inputs imputed)' : 'unavailable, so no priority is shown'}.
          </p>
        </div>

        <div style={card}>
          <h3 style={h3}>Storefront signal coverage</h3>
          {funnel ? (
            <p style={{ fontSize: '0.78rem', margin: 0 }}>
              Storefront events were recorded on {funnel.tracked_days} of {funnel.period_days} days
              {' · '}{funnel.products_with_interest} product(s) viewed or added to cart.
              {' '}{funnel.coverage_sufficient
                ? 'Coverage is sufficient for interest-based flags.'
                : 'Coverage is too sparse: storefront interest is not used, and missing events are not read as zero interest.'}
            </p>
          ) : <p style={muted}>Storefront events are unavailable.</p>}
          <p style={{ ...muted, marginTop: 8 }}>
            {report.method?.measured_vs_estimate} {report.method?.sales_definition} {report.method?.trend_rule}
          </p>
        </div>
      </div>
    </div>
  );
}
