import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isAdminPreview } from '../services/adminPreview';
import { adminToken, ADMIN_KEY } from '../services/adminSession';
import { Loader2 } from 'lucide-react';
import '../styles/admin.css';

export default function ProtectedAdminRoute() {
  const location = useLocation();
  const preview = isAdminPreview(location.search);
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    if (preview) return;
    let active = true;
    axios.get('/api/auth/pharmacist/me', { headers: { Authorization: `Bearer ${adminToken() || ''}` } })
      .then(({ data }) => { if (active) setStatus(data.data?.role === 'admin' ? 'allowed' : 'denied'); })
      .catch(() => { if (active) { sessionStorage.removeItem(ADMIN_KEY); setStatus('denied'); } });
    return () => { active = false; };
  }, [preview]);
  if (preview) return <Outlet />;
  if (status === 'checking') return <main className="admin-auth"><div className="admin-state" role="status" style={{ margin: 'auto' }}><Loader2 className="admin-spinner" size={24} aria-hidden="true" /><p>Checking administrator access...</p></div></main>;
  return status === 'allowed' ? <Outlet /> : <Navigate to="/admin/login" replace />;
}
