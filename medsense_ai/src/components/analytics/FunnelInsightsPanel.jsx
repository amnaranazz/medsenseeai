import React, { useState } from 'react';
import {
  funnelKpiTiles, journeyRows, orderOutcomeRows, outcomeSourceLabel, trendBars
} from '../../utils/salesFunnel';

const muted = { fontSize: '0.7rem', color: 'var(--gray-400)', margin: 0, lineHeight: 1.5 };
const heading = { fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.95rem', margin: '0 0 0.6rem', color: 'var(--navy)' };
const cell = { padding: '6px 8px', borderBottom: '1px solid var(--dash-border)', fontSize: '0.75rem', textAlign: 'right' };

export default function FunnelInsightsPanel({ report }) {
  const [showJourneys, setShowJourneys] = useState(false);

  if (!report || !report.kpis) {
    return null;
  }

  const tiles = funnelKpiTiles(report);
  const outcomes = orderOutcomeRows(report);
  const bars = trendBars(report);
  const journeys = journeyRows(report);
  const identity = report.identity || {};
  const quality = report.data_quality || {};
  const consultation = report.consultation || { status: 'unavailable' };
  const notes = Array.isArray(report.notes) ? report.notes : [];

  return (
    <div className="dash-card" style={{ padding: '1.25rem 1.5rem' }} data-testid="funnel-insights">
      <h3 style={{ ...heading, fontSize: '1.05rem' }}>Sales Funnel Intelligence</h3>
      <p style={{ ...muted, marginBottom: '1rem' }}>
        {report.window_days ? `Sessions that started in the last ${report.window_days} days` : 'All recorded sessions'}
        {' · '}{outcomeSourceLabel(report)}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
        {tiles.map((tile) => (
          <div key={tile.key} style={{ background: 'var(--dash-bg)', borderRadius: 10, padding: '0.75rem' }}>
            <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gray-500)' }}>{tile.label}</span>
            <strong style={{ fontSize: '1.2rem', color: 'var(--navy)' }}>{tile.value}</strong>
            <span style={{ display: 'block', ...muted }}>{tile.detail}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
        <div>
          <h4 style={heading}>Order outcomes</h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {outcomes.map((row) => (
              <span key={row.label} style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: 8, background: 'var(--dash-bg)' }}>
                {row.label}: <strong>{row.value}</strong>
              </span>
            ))}
          </div>
          <p style={{ ...muted, marginTop: 6 }}>
            An order counts as a completed purchase only when delivered and not fully refunded; cancelled and refunded orders never count.
            {report.orders?.completed_with_partial_refund ? ` ${report.orders.completed_with_partial_refund} completed order(s) had a partial refund.` : ''}
          </p>
        </div>

        <div>
          <h4 style={heading}>Pharmacist consultation (checkout branch)</h4>
          {consultation.status === 'available' ? (
            <p style={{ fontSize: '0.78rem', margin: 0 }}>
              {consultation.requested} requested ({consultation.from_cart} cart, {consultation.from_prescription} prescription)
              {' · '}{consultation.approved} approved · {consultation.rejected} rejected · {consultation.pending} pending
              {' · '}{consultation.approved_checkouts_used} approved checkout(s) used
            </p>
          ) : (
            <p style={{ fontSize: '0.78rem', margin: 0 }}>Consultation records unavailable.</p>
          )}
          <p style={{ ...muted, marginTop: 6 }}>
            Consultations are linked to customers, not to browser sessions, so they are shown beside the funnel rather than as a session stage.
          </p>
        </div>
      </div>

      <h4 style={{ ...heading, marginTop: '1.25rem' }}>
        Sessions per {report.trend_granularity === 'week' ? 'week' : 'day'}
      </h4>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 70, overflowX: 'auto' }} aria-label="Funnel sessions trend">
        {bars.map((bar) => (
          <div
            key={bar.period}
            title={bar.gap
              ? `${bar.period}: no events recorded (tracking gap, not zero)`
              : `${bar.period}: ${bar.sessions} session(s), ${bar.completed} with a completed purchase`}
            style={{
              flex: '1 0 6px',
              height: bar.gap ? '100%' : `${Math.max(bar.height, 3)}%`,
              borderRadius: 3,
              background: bar.gap
                ? 'repeating-linear-gradient(45deg, var(--dash-bg), var(--dash-bg) 3px, var(--dash-border) 3px, var(--dash-border) 6px)'
                : 'var(--blue)'
            }}
          />
        ))}
      </div>
      <p style={{ ...muted, marginTop: 4 }}>
        Hatched bars are periods with no recorded storefront events ({quality.periods_without_events ?? 0} of {bars.length}); they are unknown, not zero.
      </p>

      <h4 style={{ ...heading, marginTop: '1.25rem' }}>Identity and data quality</h4>
      <p style={{ fontSize: '0.75rem', margin: 0 }}>
        {identity.identified_sessions ?? 0} signed-in · {identity.anonymous_sessions ?? 0} anonymous · {identity.ambiguous_sessions ?? 0} shared-device sessions
        {' · '}{quality.duplicate_events_collapsed ?? 0} duplicate event(s) collapsed
        {' · '}{quality.out_of_order_sessions ?? 0} out-of-order session(s)
        {quality.invalid_rows_skipped ? ` · ${quality.invalid_rows_skipped} malformed row(s) skipped` : ''}
        {report.orders?.lifecycle_orders_without_order_created ? ` · ${report.orders.lifecycle_orders_without_order_created} order(s) with status events but no storefront order event` : ''}
      </p>
      {notes.length > 0 && (
        <ul style={{ ...muted, paddingLeft: '1.1rem', marginTop: 6 }}>
          {notes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      )}

      <button
        type="button"
        onClick={() => setShowJourneys((value) => !value)}
        style={{ marginTop: '1rem', fontSize: '0.78rem', padding: '6px 12px', borderRadius: 8, border: '1px solid var(--dash-border)', background: 'transparent', cursor: 'pointer', color: 'var(--navy)' }}
        aria-expanded={showJourneys}
      >
        {showJourneys ? 'Hide' : 'Show'} customer journeys ({journeys.length}{report.customer_journeys_truncated ? '+' : ''})
      </button>

      {showJourneys && (
        <div style={{ overflowX: 'auto', marginTop: '0.75rem' }}>
          {journeys.length === 0 ? (
            <p style={muted}>No signed-in customer activity recorded in this window. Anonymous sessions are never attributed to customers.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Customer', 'Sessions', 'Views', 'Cart +', 'Cart −', 'Checkouts', 'Orders', 'Completed', 'In progress', 'Cancelled/ refunded', 'Consultations', 'Deepest stage'].map((title) => (
                    <th key={title} style={{ ...cell, fontWeight: 600, color: 'var(--gray-500)' }}>{title}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {journeys.map((row) => (
                  <tr key={row.customerId}>
                    <td style={{ ...cell, textAlign: 'left' }}>#{row.customerId}</td>
                    <td style={cell}>{row.sessions}</td>
                    <td style={cell}>{row.views}</td>
                    <td style={cell}>{row.cart}</td>
                    <td style={cell}>{row.removals}</td>
                    <td style={cell}>{row.checkouts}</td>
                    <td style={cell}>{row.orders}</td>
                    <td style={cell}>{row.completed}</td>
                    <td style={cell}>{row.inProgress}</td>
                    <td style={cell}>{row.lost}</td>
                    <td style={cell}>{row.consultations === null ? '—' : row.consultations}</td>
                    <td style={cell}>{row.deepest}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p style={{ ...muted, marginTop: 6 }}>
            Only events recorded while the customer was signed in are attributed; activity before sign-in stays anonymous.
          </p>
        </div>
      )}
    </div>
  );
}
