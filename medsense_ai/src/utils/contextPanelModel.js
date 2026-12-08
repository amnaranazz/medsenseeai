// Pure view-model helpers for the pharmacist "Live Overview" side panel.
// Meanings come from the backend (orderStatsService / stockController); nothing is invented here.

const MAX_ALERT_ROWS = 5;

/**
 * @param {{lowStock?: object[], outOfStock?: object[]} | null | undefined} payload  /stock/alerts/low-stock data
 * @returns {{status: 'ok'|'alerts'|'unavailable', count: number, items: object[]}}
 *  `count` is the real number of low/out-of-stock products. A "nothing to report" message is NOT an alert and
 *  is never counted, so the badge can no longer read 1 next to "All items stocked".
 */
export function buildInventoryAlerts(payload) {
  if (!payload || !Array.isArray(payload.lowStock) || !Array.isArray(payload.outOfStock)) {
    return { status: 'unavailable', count: 0, items: [] };
  }

  const out = payload.outOfStock.map((p) => ({
    id: `out-${p.id}`,
    name: p.title || '—',
    detail: 'Out of stock',
    color: 'var(--red)',
  }));
  const low = payload.lowStock.map((p) => {
    const qty = Number(p.currentQty ?? 0);
    return {
      id: `low-${p.id}`,
      name: p.title || '—',
      detail: `${qty} units (min ${p.minThreshold ?? '?'})`,
      color: qty < 5 ? 'var(--red)' : 'var(--amber)',
    };
  });

  const all = [...out, ...low];
  return {
    status: all.length > 0 ? 'alerts' : 'ok',
    count: all.length,
    items: all.slice(0, MAX_ALERT_ROWS),
  };
}

/**
 * @param {object|null} todayStats  data of GET /orders/stats/today
 * @param {object|null} totalStats  data of GET /orders/stats
 * @returns {{available: boolean, orders: number, revenue: number, openOrders: number, totalOrders: number}}
 *  orders/revenue = today (Asia/Karachi), excluding cancelled/refunded. openOrders = pending+confirmed+processing
 *  across all dates. totalOrders = every order, including cancelled.
 */
export function buildTodaySnapshot(todayStats, totalStats) {
  if (!todayStats?.today || !totalStats) {
    return { available: false, orders: 0, revenue: 0, openOrders: 0, totalOrders: 0 };
  }
  return {
    available: true,
    orders: Number(todayStats.today.totalOrders ?? 0),
    revenue: Number(todayStats.today.totalRevenue ?? 0),
    openOrders: Number(todayStats.open?.orders ?? totalStats.open ?? 0),
    totalOrders: Number(totalStats.total ?? 0),
  };
}
