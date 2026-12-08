import React from 'react';
import { Activity, Plus } from 'lucide-react';
export default function AdminBrand({ auth = false }) {
  return <div className={`admin-brand${auth ? ' admin-brand-auth' : ''}`}>
    {auth ? <Activity size={32} aria-hidden="true" /> : <span className="admin-brand-mark"><Plus size={20} aria-hidden="true" /></span>}
    <div><span className="admin-brand-name">MedSenseAI</span><span className="admin-brand-caption">for Administrators</span></div>
  </div>;
}
