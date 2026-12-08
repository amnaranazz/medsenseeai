import React, { useEffect, useState } from 'react';
import adminService from '../../services/adminService';
import Button from '../../components/common/Button';
import { AlertCircle, Loader2, ReceiptText, TrendingUp, DollarSign } from 'lucide-react';
import { isAdminPreview } from '../../services/adminPreview';

const currency = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', minimumFractionDigits: 2 });
const money = value => value == null || value === '' || !Number.isFinite(Number(value)) ? 'Unavailable' : currency.format(Number(value));

export default function AdminProfitPage() {
  const [profitData, setProfitData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAdminPreview()) {
      setProfitData(null);
      setError('Profit data is unavailable in UI preview. No financial records are loaded.');
      return;
    }
    loadProfitData();
  }, []);

  const loadProfitData = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await adminService.getProfitStats();
      setProfitData(data.data);
    } catch (err) {
      console.error('Failed to load profit data:', err);
      setError('Profit data unavailable. Please try loading again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="admin-profit">
      <div className="admin-page-heading">
        <div>
          <h1>Profit Analytics</h1>
          <p className="admin-description">Comprehensive profit analysis with product breakdown and trends.</p>
        </div>
      </div>

      {/* Profit Summary Cards */}
      {profitData && profitData.summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <TrendingUp size={20} style={{ color: '#10b981' }} />
              <span style={{ fontSize: '14px', color: '#666' }}>Total Profit</span>
            </div>
            <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#10b981' }}>
              {money(profitData.summary.totalProfit)}
            </div>
            <div style={{ fontSize: '12px', color: '#999', marginTop: '5px' }}>
              Margin: {profitData.summary.profitMargin}%
            </div>
          </div>

          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <DollarSign size={20} style={{ color: '#3b82f6' }} />
              <span style={{ fontSize: '14px', color: '#666' }}>Total Revenue</span>
            </div>
            <div style={{ fontSize: '28px', fontWeight: 'bold' }}>
              {money(profitData.summary.totalRevenue)}
            </div>
            <div style={{ fontSize: '12px', color: '#999', marginTop: '5px' }}>
              From {profitData.summary.totalInvoices} invoices
            </div>
          </div>

          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <ReceiptText size={20} style={{ color: '#f59e0b' }} />
              <span style={{ fontSize: '14px', color: '#666' }}>Total Cost</span>
            </div>
            <div style={{ fontSize: '28px', fontWeight: 'bold' }}>
              {money(profitData.summary.totalCost)}
            </div>
          </div>

          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <TrendingUp size={20} style={{ color: '#8b5cf6' }} />
              <span style={{ fontSize: '14px', color: '#666' }}>Avg Profit/Item</span>
            </div>
            <div style={{ fontSize: '28px', fontWeight: 'bold' }}>
              {money(profitData.summary.averageProfit)}
            </div>
          </div>
        </div>
      )}

      <div className="dash-card">
        {error ? (
          <div className="admin-state" role="alert">
            <AlertCircle size={28} aria-hidden="true" />
            <h2>Report unavailable</h2>
            <p>{error}</p>
            <Button variant="outline" onClick={loadProfitData}>Try again</Button>
          </div>
        ) : loading ? (
          <div className="admin-state" role="status">
            <Loader2 className="admin-spinner" size={24} aria-hidden="true" />
            <p>Loading profit analytics...</p>
          </div>
        ) : !profitData || !profitData.topProducts || !profitData.topProducts.length ? (
          <div className="admin-state">
            <ReceiptText size={28} aria-hidden="true" />
            <h2>No profit data</h2>
            <p>Profit data will appear when invoice records are available.</p>
          </div>
        ) : (
          <>
            <h3 style={{ marginBottom: '15px' }}>Top Profitable Products</h3>
            <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Top products by profit">
              <table className="admin-table">
                <caption className="admin-sr-only">Top 20 products by profit</caption>
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col" className="admin-number">Sales Count</th>
                    <th scope="col" className="admin-number">Total Quantity</th>
                    <th scope="col" className="admin-number">Revenue</th>
                    <th scope="col" className="admin-number">Profit</th>
                    <th scope="col" className="admin-number">Avg Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {profitData.topProducts.map((product, i) => (
                    <tr key={i}>
                      <td>{product.productName}</td>
                      <td className="admin-number">{product.salesCount}</td>
                      <td className="admin-number">{product.totalQuantity}</td>
                      <td className="admin-number">{money(product.totalRevenue)}</td>
                      <td className="admin-number" style={{ color: '#10b981', fontWeight: 'bold' }}>
                        {money(product.totalProfit)}
                      </td>
                      <td className="admin-number">{money(product.averageProfit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
