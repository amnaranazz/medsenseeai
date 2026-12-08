import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ReceiptText, TrendingUp, LogOut, Menu, X, UserCheck } from 'lucide-react';
import AdminBrand from '../components/admin/AdminBrand';
import '../styles/admin.css';
import { ADMIN_KEY } from '../services/adminSession';
import { isAdminPreview } from '../services/adminPreview';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const preview = isAdminPreview(location.search);
  const previewQuery = preview ? '?preview=1' : '';
  const [open, setOpen] = useState(false);
  
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const close = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);

  const getPageTitle = () => {
    if (location.pathname.endsWith('/profit')) return 'Profit';
    if (location.pathname.endsWith('/approvals')) return 'Pharmacist Approvals';
    return 'Billing';
  };

  return (
    <div className="admin-app">
      <aside className={`admin-sidebar${open ? ' is-open' : ''}`} id="admin-navigation">
        <AdminBrand />
        <nav aria-label="Admin navigation" className="admin-nav">
          <NavLink to={`/admin/billing${previewQuery}`}>
            <ReceiptText size={18} aria-hidden="true" />
            Billing
          </NavLink>
          <NavLink to={`/admin/profit${previewQuery}`}>
            <TrendingUp size={18} aria-hidden="true" />
            Profit
          </NavLink>
          <NavLink to={`/admin/approvals${previewQuery}`}>
            <UserCheck size={18} aria-hidden="true" />
            Pharmacist Approvals
          </NavLink>
          <button 
            type="button" 
            onClick={() => { 
              sessionStorage.removeItem(ADMIN_KEY); 
              navigate('/admin/login', { replace: true }); 
            }}
          >
            <LogOut size={18} aria-hidden="true" />
            Logout
          </button>
        </nav>
      </aside>
      <div className="admin-body">
        <header className="admin-topbar">
          <button 
            className="admin-menu-toggle" 
            type="button" 
            aria-label={open ? 'Close navigation' : 'Open navigation'} 
            aria-expanded={open} 
            aria-controls="admin-navigation" 
            onClick={() => setOpen(value => !value)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="admin-topbar-title">{getPageTitle()}</span>
          <span className="admin-topbar-caption">Administrator portal</span>
        </header>
        <main className="admin-main" id="admin-content">
          {preview && (
            <p className="admin-alert" role="status">
              UI preview — no backend connection. Changes are not saved.
            </p>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
