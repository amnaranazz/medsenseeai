import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ADMIN_KEY } from '../../services/adminSession';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import Button from '../../components/common/Button';
import AdminBrand from '../../components/admin/AdminBrand';
import '../../styles/admin.css';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  return <main className="admin-auth">
    <section className="admin-auth-brand"><AdminBrand auth /><div><h2>Pharmacy administration</h2><p>Billing and profit in one place.</p></div><span>MedSenseAI</span></section>
    <section className="admin-auth-content"><form className="admin-auth-form" aria-labelledby="admin-login-title" aria-busy={busy} onSubmit={async event => {
    event.preventDefault(); if (busy) return; setBusy(true); setError(''); sessionStorage.removeItem(ADMIN_KEY);
    try {
      const { data } = await axios.post('/api/auth/pharmacist/login', { email: email.trim(), password }, { timeout: 15000 });
      if (data.data?.user?.role !== 'admin') throw new Error('Administrator access required');
      sessionStorage.setItem(ADMIN_KEY, JSON.stringify({ ...data.data.user, token: data.data.token }));
      navigate('/admin/billing', { replace: true });
    } catch (err) { setError(err.response?.data?.message || (err.message === 'Administrator access required' ? err.message : 'Unable to sign in. Please try again.')); }
    finally { setBusy(false); }
  }}>
    <div className="admin-mobile-brand"><AdminBrand /></div>
    <h1 id="admin-login-title">Welcome Back!</h1><p className="admin-description">Sign in to your administrator account.</p>
    <div className="auth-field"><label className="auth-label" htmlFor="admin-email">Email Address</label><div className="admin-auth-input-wrap"><Mail size={16} aria-hidden="true" /><input id="admin-email" className="auth-input" type="email" autoComplete="username" required value={email} onChange={e => { setEmail(e.target.value); setError(''); }} placeholder="email@example.com" /></div></div>
    <div className="auth-field"><label className="auth-label" htmlFor="admin-password">Password</label><div className="admin-auth-input-wrap"><Lock size={16} aria-hidden="true" /><input id="admin-password" className="auth-input" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e => { setPassword(e.target.value); setError(''); }} /><button type="button" className="admin-password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></div>
    {error && <div className="admin-alert" role="alert"><AlertCircle size={18} aria-hidden="true" /><span>{error}</span></div>}
    <Button type="submit" size="lg" loading={busy} icon={ArrowRight} iconPosition="right" style={{ width: '100%' }}>Sign in</Button>
    <div style={{ marginTop: '1rem', textAlign: 'center' }}>
      <span style={{ color: '#666', fontSize: '0.875rem' }}>Don't have an account? </span>
      <button 
        type="button"
        onClick={() => navigate('/admin/register')}
        style={{ 
          background: 'none', 
          border: 'none', 
          color: '#2563eb', 
          cursor: 'pointer',
          fontSize: '0.875rem',
          fontWeight: '600',
          textDecoration: 'underline'
        }}
      >
        Create Account
      </button>
    </div>
  </form></section></main>;
}
