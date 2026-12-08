import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';

import api from '../../services/api';
import { startLiveDataRefresh } from '../../services/liveDataRefresh';
import { getBand, getDisplayScore, getProvisionalBand } from '../../utils/leadScoring';

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function normalizeLead(row) {
  const scoring = row?.scoring || {};
  const displayScore = getDisplayScore(scoring);
  const activity = row?.activity || {};

  return {
    id: Number(row.customer_id),
    name: row.customer_name || `Customer #${row.customer_id}`,
    email: row.email || '-',
    totalOrders: Number(row.order_count || 0),
    status: scoring.status || 'insufficient_data',
    displayScore,
    activityAvailable: activity.available === true,
    activity: {
      purchases: numberOrNull(activity.purchases_30d) ?? 0,
      carts: numberOrNull(activity.cart_adds_30d),
      views: numberOrNull(activity.views_30d),
    },
  };
}

function signalFor(lead) {
  if (lead.status === 'model_unavailable') return 'Model score temporarily unavailable';
  if (!lead.activityAvailable && lead.activity.purchases === 0) return 'Recent activity unavailable';
  if ((lead.activity.carts ?? 0) >= 10) return 'Strong cart and browsing activity';
  if (lead.activity.purchases >= 5) return 'Strong recent purchase activity';
  if (lead.activity.purchases >= 2) return 'Consistent recent purchase activity';
  if ((lead.activity.carts ?? 0) > 0 || (lead.activity.views ?? 0) >= 5) return 'Active product interest';
  if (lead.displayScore?.kind === 'provisional') return 'Limited recent activity';
  return 'Steady customer history';
}

function activityValue(value) {
  return value === null ? '—' : value;
}

export default function LeadScoring() {
  const activeRequest = useRef(null);
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setError('');
    refresh ? setRefreshing(true) : setLoading(true);

    try {
      const options = { params: { limit: 100 }, signal: controller.signal, timeout: 60000 };
      const response = refresh
        ? await api.post('/leads/recalculate', null, options)
        : await api.get('/leads', options);

      if (controller.signal.aborted) return;
      const rows = response?.data?.data?.leads;
      setLeads(Array.isArray(rows) ? rows.map(normalizeLead) : []);
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error('Lead scoring load failed:', err);
      setLeads([]);
      setError(err?.response?.data?.message || 'Lead scoring data is currently unavailable.');
    } finally {
      if (activeRequest.current === controller && !controller.signal.aborted) {
        activeRequest.current = null;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    load(false);
    return () => activeRequest.current?.abort();
  }, [load]);

  // Quietly pick up newly recorded customer activity (about once a minute while the tab is visible).
  // Scores are computed on demand from current records, so this needs no cache invalidation. It never shows a
  // spinner or an error and keeps the rows already on screen if a refresh fails.
  useEffect(() => startLiveDataRefresh(async () => {
    if (activeRequest.current) return;
    try {
      const response = await api.get('/leads', { params: { limit: 100 }, timeout: 60000 });
      const rows = response?.data?.data?.leads;
      if (!activeRequest.current && Array.isArray(rows)) setLeads(rows.map(normalizeLead));
    } catch {
      // keep the current rows
    }
  }, { intervalMs: 60000 }), []);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = term
      ? leads.filter((lead) => (
          lead.name.toLowerCase().includes(term) ||
          lead.email.toLowerCase().includes(term) ||
          String(lead.id).includes(term)
        ))
      : leads;

    return [...filtered]
      .map((lead) => {
        const score = lead.displayScore?.value ?? null;
        const tier = lead.displayScore?.kind === 'provisional'
          ? getProvisionalBand(score)
          : getBand(score, lead.status);
        return { ...lead, score, tier, signal: signalFor(lead) };
      })
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.name.localeCompare(b.name));
  }, [leads, search]);

  return (
    <div className="lead-page">
      <div className="lead-governance" aria-label="Lead scoring summary">
        <strong>60-Day Analysis</strong>
        <span>Next 30-Day Purchase Target</span>
        <span>7/14/30-Day Provisional Activity</span>
        <span>On-Demand AI Scoring</span>
      </div>

      <div className="lead-banner">
        <ShieldCheck size={16} />
        <span><strong>Unified Lead View</strong> — model scores and low-confidence provisional activity scores are clearly labelled.</span>
      </div>

      {error && <div className="lead-error">{error}</div>}

      <section className="lead-table-card">
        <header className="lead-table-top">
          <div>
            <h1>Customer Lead Overview</h1>
            <p>Highest lead scores appear first.</p>
          </div>

          <div className="lead-actions">
            <label className="lead-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search customers..."
                aria-label="Search customers"
              />
            </label>
            <button
              className="lead-refresh"
              type="button"
              onClick={() => load(true)}
              disabled={loading || refreshing}
              aria-label="Refresh lead scoring"
            >
              <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
            </button>
          </div>
        </header>

        <div className="lead-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Total Orders</th>
                <th>Lead Score</th>
                <th>Recent Activity</th>
                <th>Lead Tier</th>
                <th>Key Signal</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="lead-empty">Loading customer analysis...</td></tr>
              ) : visible.length === 0 ? (
                <tr><td colSpan={6} className="lead-empty">No registered customers found.</td></tr>
              ) : visible.map((lead) => (
                <tr key={lead.id}>
                  <td>
                    <div className="lead-name">{lead.name}</div>
                    <div className="lead-email">{lead.email}</div>
                    <div className="lead-id">Customer #{lead.id}</div>
                  </td>
                  <td className="lead-orders">{lead.totalOrders}</td>
                  <td>
                    {lead.displayScore ? (
                      <>
                        <div className="lead-score">{lead.score.toFixed(2)}</div>
                        <div className={`lead-score-meta ${lead.displayScore.kind}`}>
                          {lead.displayScore.kind === 'model'
                            ? 'trained model score'
                            : `${lead.displayScore.confidence} · ${lead.displayScore.windowDays}-day provisional`}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="lead-no-score">—</div>
                        <div className="lead-score-meta">score unavailable</div>
                      </>
                    )}
                  </td>
                  <td>
                    <div className="lead-activity">
                      <span><strong>{activityValue(lead.activity.purchases)}</strong> purchases</span>
                      <b>|</b>
                      <span><strong>{activityValue(lead.activity.carts)}</strong> carts</span>
                      <b>|</b>
                      <span><strong>{activityValue(lead.activity.views)}</strong> views</span>
                    </div>
                  </td>
                  <td><span className={`lead-tier ${lead.tier.cls}`}>{lead.tier.label}</span></td>
                  <td className="lead-signal" title={lead.signal}>{lead.signal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="lead-footer">Showing {visible.length} of {leads.length} customers</footer>
      </section>

      <style>{`
        .lead-page { max-width: 1480px; margin: 0 auto; padding: 1rem 1.25rem 2rem; color: #172b46; }
        .lead-governance { display: flex; align-items: center; flex-wrap: wrap; gap: .55rem; padding: .75rem 1rem; margin-bottom: .75rem; border: 1px solid #dce3ec; border-radius: 12px; background: #fff; color: #6b7c93; font-size: .78rem; box-shadow: 0 3px 14px rgba(15,35,65,.04); }
        .lead-governance strong { color: #223954; }
        .lead-governance span + span::before, .lead-governance strong + span::before { content: '|'; margin-right: .55rem; color: #a8b4c4; }
        .lead-banner { display: flex; align-items: center; gap: .55rem; padding: .7rem 1rem; margin-bottom: .9rem; border: 1px solid #a7efc5; border-radius: 12px; background: #eefcf4; color: #237a4c; font-size: .79rem; }
        .lead-error { margin-bottom: .85rem; padding: .7rem 1rem; border: 1px solid #fecaca; border-radius: 10px; background: #fef2f2; color: #b91c1c; font-size: .82rem; }
        .lead-table-card { overflow: hidden; border: 1px solid #dce3ec; border-radius: 14px; background: #fff; box-shadow: 0 8px 25px rgba(15,35,65,.06); }
        .lead-table-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem 1.15rem; }
        .lead-table-top h1 { margin: 0; font-size: 1rem; font-weight: 750; }
        .lead-table-top p { margin: .2rem 0 0; color: #91a0b4; font-size: .73rem; }
        .lead-actions { display: flex; align-items: center; gap: .5rem; }
        .lead-search { display: flex; align-items: center; gap: .55rem; width: min(300px,48vw); padding: .58rem .75rem; border: 1px solid #dce3ec; border-radius: 10px; color: #91a0b4; background: #fff; }
        .lead-search:focus-within { border-color: #8ab4ef; box-shadow: 0 0 0 3px rgba(59,130,246,.1); }
        .lead-search input { width: 100%; border: 0; outline: 0; color: #233a57; font: inherit; font-size: .79rem; }
        .lead-refresh { display: grid; place-items: center; width: 38px; height: 38px; border: 1px solid #dce3ec; border-radius: 10px; background: #fff; color: #526b88; cursor: pointer; }
        .lead-refresh:hover:not(:disabled) { background: #f5f8fc; color: #2563eb; }
        .lead-refresh:disabled { opacity: .55; cursor: default; }
        .lead-table-scroll { overflow-x: auto; }
        .lead-table-card table { width: 100%; min-width: 940px; border-collapse: collapse; table-layout: fixed; }
        .lead-table-card th { padding: .72rem 1.15rem; border-top: 1px solid #e7ecf2; border-bottom: 1px solid #e1e7ef; background: #f6f8fb; color: #708198; font-size: .68rem; font-weight: 750; letter-spacing: .035em; text-align: left; text-transform: uppercase; }
        .lead-table-card th:nth-child(1) { width: 23%; } .lead-table-card th:nth-child(2) { width: 11%; } .lead-table-card th:nth-child(3) { width: 13%; } .lead-table-card th:nth-child(4) { width: 21%; } .lead-table-card th:nth-child(5) { width: 11%; } .lead-table-card th:nth-child(6) { width: 21%; }
        .lead-table-card td { padding: .85rem 1.15rem; border-bottom: 1px solid #edf1f5; vertical-align: middle; font-size: .78rem; }
        .lead-table-card tbody tr:hover { background: #fbfcfe; }
        .lead-name { margin-bottom: .18rem; font-size: .84rem; font-weight: 700; color: #1d334f; }
        .lead-email, .lead-id { color: #8b9bb0; font-size: .67rem; line-height: 1.35; }
        .lead-orders { font-size: .85rem !important; font-weight: 700; }
        .lead-score { font-size: 1rem; font-weight: 780; color: #173354; }
        .lead-no-score { font-size: 1rem; font-weight: 700; color: #9aa8b8; }
        .lead-score-meta { margin-top: .16rem; color: #93a2b5; font-size: .65rem; white-space: nowrap; }
        .lead-score-meta.provisional { color: #6d7f95; font-weight: 650; }
        .lead-activity { display: flex; align-items: center; gap: .38rem; color: #52667f; white-space: nowrap; }
        .lead-activity b { color: #c5cfda; font-weight: 400; } .lead-activity strong { color: #263f5e; }
        .lead-tier { display: inline-flex; align-items: center; padding: .34rem .62rem; border-radius: 999px; font-size: .68rem; font-weight: 750; white-space: nowrap; }
        .tier-very-high { background: #eafaf2; color: #16845a; } .tier-high { background: #edf8f3; color: #278461; } .tier-medium { background: #fff8e7; color: #ad6c16; } .tier-low { background: #f2f5f8; color: #64748b; } .tier-none { background: #edf1f5; color: #69798d; }
        .lead-signal { overflow: hidden; color: #53677f; text-overflow: ellipsis; white-space: nowrap; }
        .lead-empty { padding: 2rem !important; color: #8494a8; text-align: center; }
        .lead-footer { padding: .72rem 1.15rem; color: #8494a8; font-size: .7rem; }
        .spin { animation: lead-spin .8s linear infinite; } @keyframes lead-spin { to { transform: rotate(360deg); } }
        @media (max-width: 720px) { .lead-page { padding: .75rem; } .lead-table-top { align-items: stretch; flex-direction: column; } .lead-actions, .lead-search { width: 100%; } .lead-governance span + span::before, .lead-governance strong + span::before { display: none; } }
      `}</style>
    </div>
  );
}
