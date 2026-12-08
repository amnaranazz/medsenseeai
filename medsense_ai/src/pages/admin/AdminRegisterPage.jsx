import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import Button from '../../components/common/Button';
import AdminBrand from '../../components/admin/AdminBrand';
import '../../styles/admin.css';

export default function AdminRegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;

    // Validation
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const { data } = await axios.post('/api/auth/pharmacist/register', {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role: 'admin'
      }, { timeout: 15000 });

      // Registration successful - show message and redirect to login
      alert('Admin account created successfully! Please login.');
      navigate('/admin/login');
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Unable to create account. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="admin-auth">
      <section className="admin-auth-brand">
        <AdminBrand auth />
        <div>
          <h2>Pharmacy administration</h2>
          <p>Create your administrator account.</p>
        </div>
        <span>MedSenseAI</span>
      </section>

      <section className="admin-auth-content">
        <form 
          className="admin-auth-form" 
          aria-labelledby="admin-register-title" 
          aria-busy={busy}
          onSubmit={handleSubmit}
        >
          <div className="admin-mobile-brand">
            <AdminBrand />
          </div>

          <h1 id="admin-register-title">Create Admin Account</h1>
          <p className="admin-description">Sign up as an administrator.</p>

          {/* Full Name */}
          <div className="auth-field">
            <label className="auth-label" htmlFor="admin-fullname">
              Full Name
            </label>
            <div className="admin-auth-input-wrap">
              <User size={16} aria-hidden="true" />
              <input
                id="admin-fullname"
                className="auth-input"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setError('');
                }}
                placeholder="Your full name"
              />
            </div>
          </div>

          {/* Email */}
          <div className="auth-field">
            <label className="auth-label" htmlFor="admin-email">
              Email Address
            </label>
            <div className="admin-auth-input-wrap">
              <Mail size={16} aria-hidden="true" />
              <input
                id="admin-email"
                className="auth-input"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="email@example.com"
              />
            </div>
          </div>

          {/* Password */}
          <div className="auth-field">
            <label className="auth-label" htmlFor="admin-password">
              Password
            </label>
            <div className="admin-auth-input-wrap">
              <Lock size={16} aria-hidden="true" />
              <input
                id="admin-password"
                className="auth-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="At least 6 characters"
              />
              <button
                type="button"
                className="admin-password-toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="auth-field">
            <label className="auth-label" htmlFor="admin-confirm-password">
              Confirm Password
            </label>
            <div className="admin-auth-input-wrap">
              <Lock size={16} aria-hidden="true" />
              <input
                id="admin-confirm-password"
                className="auth-input"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError('');
                }}
                placeholder="Re-enter password"
              />
              <button
                type="button"
                className="admin-password-toggle"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showConfirmPassword}
                onClick={() => setShowConfirmPassword((value) => !value)}
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="admin-alert" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            loading={busy}
            icon={ArrowRight}
            iconPosition="right"
            style={{ width: '100%' }}
          >
            Create Account
          </Button>

          <div style={{ marginTop: '1rem', textAlign: 'center' }}>
            <span style={{ color: '#666', fontSize: '0.875rem' }}>
              Already have an account?{' '}
            </span>
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '600',
                textDecoration: 'underline',
              }}
            >
              Sign In
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
