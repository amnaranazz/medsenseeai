import React, { useState } from 'react';
import { FilePlus2, ReceiptText } from 'lucide-react';
import Button from '../../components/common/Button';
import InvoiceComposerModal from '../../components/modals/InvoiceComposerModal';

export default function AdminPreviewBilling() {
  const [section, setSection] = useState('invoices');
  const [open, setOpen] = useState(false);
  return <div className="admin-billing">
    <div className="admin-billing-actions" role="group" aria-label="Billing workspace">
      <Button aria-pressed={section === 'invoices'} variant={section === 'invoices' ? 'primary' : 'outline'} onClick={() => setSection('invoices')}>Invoices and orders</Button>
      <Button aria-pressed={section === 'payments'} variant={section === 'payments' ? 'primary' : 'outline'} onClick={() => setSection('payments')}>Record payment</Button>
    </div>
    <div className="admin-page-heading"><h1>{section === 'invoices' ? 'Invoices / POS' : 'Record Payment'}</h1><p className="admin-description">Preview the billing interface. Customer, order and product data require a backend.</p></div>
    {section === 'invoices' ? <>
      <Button icon={FilePlus2} onClick={() => setOpen(true)}>New Invoice</Button>
      <div className="dash-card admin-state" style={{ marginTop: '1rem' }}><ReceiptText size={28} aria-hidden="true" /><h2>No invoices loaded</h2><p>Use New Invoice to inspect the form and address summary. Saving is unavailable in preview.</p></div>
    </> : <div className="dash-card" style={{ padding: '1.5rem', maxWidth: 650 }}>
      <div className="auth-field"><label className="auth-label" htmlFor="preview-customer">Customer</label><select className="auth-input" id="preview-customer" disabled><option>Customers unavailable in preview</option></select></div>
      <div className="auth-field"><label className="auth-label" htmlFor="preview-amount">Amount Received</label><input className="auth-input" id="preview-amount" type="number" min="0" step="0.01" placeholder="Enter amount" /></div>
      <div className="auth-field"><label className="auth-label" htmlFor="preview-payment-date">Payment Date</label><input className="auth-input" id="preview-payment-date" type="date" /></div>
      <div className="auth-field"><label className="auth-label" htmlFor="preview-method">Payment Method</label><select className="auth-input" id="preview-method"><option>Cash on Delivery</option><option>Card</option><option>Bank Transfer</option><option>Digital Wallet</option></select></div>
      <div className="auth-field"><label className="auth-label" htmlFor="preview-reference">Reference Number</label><input className="auth-input" id="preview-reference" /></div>
      <Button disabled>Save payment (unavailable in preview)</Button>
    </div>}
    <div className="admin-workspace"><InvoiceComposerModal isOpen={open} onClose={() => setOpen(false)} catalog={{ customers: [], products: [] }} currentUserName="UI Preview" onSubmit={async () => { throw new Error('Saving is unavailable in UI preview.'); }} /></div>
  </div>;
}
