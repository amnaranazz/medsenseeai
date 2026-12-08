import React, { useState, useEffect } from 'react';
import Button from '../../components/common/Button';
import Orders from '../dashboard/Orders';
import RecordPayment from '../dashboard/RecordPayment';
import AdminPreviewBilling from './AdminPreviewBilling';
import { isAdminPreview } from '../../services/adminPreview';
import adminService from '../../services/adminService';

export default function AdminBillingPage() {
  const [section, setSection] = useState('invoices');
  const [paymentVisited, setPaymentVisited] = useState(false);
  const [billingStats, setBillingStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (section === 'invoices') {
      loadBillingStats();
    }
  }, [section]);

  const loadBillingStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getBillingStats();
      setBillingStats(data.data);
    } catch (err) {
      console.error('Failed to load billing stats:', err);
      setError('Failed to load billing statistics');
    } finally {
      setLoading(false);
    }
  };

  if (isAdminPreview()) return <AdminPreviewBilling />;

  return (
    <div className="admin-billing">
      <div className="admin-billing-actions" role="group" aria-label="Billing workspace">
        <Button 
          variant={section === 'invoices' ? 'primary' : 'outline'} 
          aria-pressed={section === 'invoices'} 
          onClick={() => setSection('invoices')}
        >
          Invoices and orders
        </Button>
        <Button 
          variant={section === 'payments' ? 'primary' : 'outline'} 
          aria-pressed={section === 'payments'} 
          onClick={() => { 
            setPaymentVisited(true); 
            setSection('payments'); 
          }}
        >
          Record payment
        </Button>
      </div>

      {/* Billing Statistics Summary */}
      {section === 'invoices' && billingStats && (
        <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', marginBottom: '20px' }}>
          <h3 style={{ marginBottom: '15px' }}>Billing Summary</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
            <div style={{ background: 'white', padding: '15px', borderRadius: '6px' }}>
              <div style={{ fontSize: '14px', color: '#666', marginBottom: '5px' }}>Total Revenue</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#10b981' }}>
                Rs. {billingStats.summary?.totalRevenue?.toLocaleString() || 0}
              </div>
            </div>
            <div style={{ background: 'white', padding: '15px', borderRadius: '6px' }}>
              <div style={{ fontSize: '14px', color: '#666', marginBottom: '5px' }}>Total Invoices</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>
                {billingStats.summary?.totalInvoices || 0}
              </div>
            </div>
            <div style={{ background: 'white', padding: '15px', borderRadius: '6px' }}>
              <div style={{ fontSize: '14px', color: '#666', marginBottom: '5px' }}>Unpaid Amount</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f59e0b' }}>
                Rs. {billingStats.summary?.unpaidAmount?.toLocaleString() || 0}
              </div>
            </div>
            <div style={{ background: 'white', padding: '15px', borderRadius: '6px' }}>
              <div style={{ fontSize: '14px', color: '#666', marginBottom: '5px' }}>Average Order</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>
                Rs. {billingStats.summary?.averageOrderValue?.toFixed(2) || 0}
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div style={{ padding: '15px', background: '#fee2e2', color: '#991b1b', borderRadius: '6px', marginBottom: '20px' }}>
          {error}
        </div>
      )}

      <div className="admin-workspace" hidden={section !== 'invoices'}>
        <Orders />
      </div>
      <div className="admin-workspace admin-payment" hidden={section !== 'payments'}>
        {paymentVisited && <RecordPayment />}
      </div>
    </div>
  );
}
