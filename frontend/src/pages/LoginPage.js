import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const styles = {
  goldText: {
    background: 'linear-gradient(135deg, #F1D592 20%, #A87A51 90%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  tabRow: {
    display: 'flex',
    gap: '6px',
    padding: '4px',
    borderRadius: '12px',
    background: 'rgba(0, 0, 0, 0.28)',
    border: '1px solid rgba(241, 213, 146, 0.14)',
    marginBottom: '20px',
  },
  tabBtn: (active) => ({
    flex: 1,
    padding: '8px 10px',
    borderRadius: '9px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: active ? '700' : '600',
    color: active ? '#fff' : 'rgba(251,246,238,0.68)',
    background: active ? 'linear-gradient(135deg, #A87A51, #754B2E)' : 'transparent',
    boxShadow: active ? '0 4px 12px rgba(168,122,81,0.3)' : 'none',
    transition: 'all 0.2s ease',
  }),
  label: {
    display: 'block',
    color: 'rgba(251,246,238,0.78)',
    fontSize: '12px',
    fontWeight: '600',
    marginBottom: '6px',
  },
  btn: {
    width: '100%',
    padding: '12px 16px',
    background: 'linear-gradient(135deg, #A87A51, #754B2E)',
    border: 'none',
    borderRadius: '10px',
    color: '#fff',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(168,122,81,0.35)',
    transition: 'opacity 0.2s ease',
  },
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Single-Glance Mode: 'signin' or 'reset'
  const [authMode, setAuthMode] = useState('signin');

  // Forgot Password / OTP State
  const [otpStep, setOtpStep] = useState(1); // 1 = enter email, 2 = enter otp + new pass
  const [resetEmail, setResetEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const from = location.state?.from?.pathname || null;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error('Please fill in all fields');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      if (!user) throw new Error('Invalid email or password.');
      toast.success(`Welcome back, ${user.name || 'User'}!`);
      if (from) return navigate(from, { replace: true });
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'staff') navigate('/staff');
      else navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Login failed. Check your credentials.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const isStaticHost =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    !process.env.REACT_APP_API_URL;

  // Step 1: Request OTP
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!resetEmail) return toast.error('Please enter your registered email address');
    setOtpLoading(true);

    if (isStaticHost) {
      const mockOtp = '123456';
      toast.success(`OTP generated: ${mockOtp} (Demo Mode)`);
      toast(`Verification Code: ${mockOtp}`, { icon: '🔑', duration: 8000 });
      setOtpStep(2);
      setOtpLoading(false);
      return;
    }

    try {
      const res = await (await import('../api/axios')).default.post('/auth/forgot-password-otp', {
        email: resetEmail.trim(),
      });
      toast.success(res.data?.message || 'OTP sent to your email!');
      if (res.data?.devOtp) {
        toast(`Dev OTP: ${res.data.devOtp}`, { icon: '🔑', duration: 8000 });
      }
      setOtpStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to send OTP. Please check the email.');
    } finally {
      setOtpLoading(false);
    }
  };

  // Step 2: Verify OTP and Reset Password
  const handleVerifyOtpAndReset = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      return toast.error('Please enter the 6-digit OTP code');
    }
    if (!newPassword || newPassword.length < 8) {
      return toast.error('New password must be at least 8 characters');
    }
    if (newPassword !== confirmPassword) {
      return toast.error('Passwords do not match');
    }

    setOtpLoading(true);

    if (isStaticHost) {
      toast.success('Password updated successfully! You can now log in.');
      setAuthMode('signin');
      setOtpStep(1);
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setForm((prev) => ({ ...prev, email: resetEmail, password: newPassword }));
      setOtpLoading(false);
      return;
    }

    try {
      const res = await (await import('../api/axios')).default.post('/auth/reset-password-otp', {
        email: resetEmail.trim(),
        otp: otpCode.trim(),
        newPassword,
      });
      toast.success(res.data?.message || 'Password reset successful!');
      setAuthMode('signin');
      setOtpStep(1);
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setForm((prev) => ({ ...prev, email: resetEmail, password: '' }));
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to reset password. Check OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  const switchToReset = () => {
    setResetEmail((prev) => prev || form.email || '');
    setAuthMode('reset');
  };

  return (
    <div className="buc-login-page">
      <div className="buc-login-shell">
        {/* Left Brand & Quick Context Column */}
        <section className="buc-login-brand" aria-label="BakeUrCurls Account Benefits">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: '999px',
              background: 'rgba(168,122,81,0.14)',
              border: '1px solid rgba(241,213,146,0.28)',
              fontSize: '12px',
              fontWeight: '600',
              color: '#F1D592',
              marginBottom: '18px',
            }}
          >
            <span>✨</span> Trivandrum's Curly Hair Sanctuary
          </div>

          <h1
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: 'clamp(30px, 3.4vw, 42px)',
              fontWeight: '700',
              color: '#FBF6EE',
              lineHeight: 1.15,
              marginBottom: '12px',
            }}
          >
            Your Curls, <span style={styles.goldText}>All In One Place.</span>
          </h1>

          <p
            style={{
              color: 'rgba(251,246,238,0.7)',
              fontSize: '15px',
              lineHeight: 1.65,
              maxWidth: '430px',
              marginBottom: '22px',
            }}
          >
            Sign in once to manage appointments, rate your stylists, redeem loyalty coupons, or access the salon management portal.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', marginBottom: '24px' }}>
            {[
              { icon: '📅', text: 'View upcoming appointments & past curl history' },
              { icon: '🎁', text: 'Access mobile-linked loyalty rewards & VIP discounts' },
              { icon: '🔐', text: 'Unified access for Customers, Stylists & Admins' },
            ].map((item) => (
              <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'rgba(251,246,238,0.85)' }}>
                <span
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    background: 'rgba(168,122,81,0.2)',
                    border: '1px solid rgba(168,122,81,0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    fontSize: '14px',
                  }}
                >
                  {item.icon}
                </span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
            <span style={{ color: 'rgba(251,246,238,0.5)' }}>Just booking quickly?</span>
            <Link to="/book" style={{ color: '#F1D592', fontWeight: '600', textDecoration: 'none' }}>
              Book without logging in →
            </Link>
          </div>
        </section>

        {/* Right Compact Auth Card */}
        <section aria-label="Account Authentication">
          <div className="buc-login-card">
            {/* Inline Mode Tabs */}
            <div role="tablist" aria-label="Authentication mode" style={styles.tabRow}>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signin'}
                style={styles.tabBtn(authMode === 'signin')}
                onClick={() => setAuthMode('signin')}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'reset'}
                style={styles.tabBtn(authMode === 'reset')}
                onClick={switchToReset}
              >
                Reset Password (OTP)
              </button>
            </div>

            {authMode === 'signin' ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', gap: '8px' }}>
                  <div>
                    <h2 style={{ color: '#FBF6EE', fontSize: '21px', fontWeight: '700', margin: 0 }}>
                      Welcome Back
                    </h2>
                    <p style={{ color: 'rgba(251,246,238,0.55)', fontSize: '12px', marginTop: '2px' }}>
                      Customer, Staff &amp; Admin portal
                    </p>
                  </div>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: '600',
                      background: 'rgba(16,185,129,0.14)',
                      color: '#6EE7B7',
                      border: '1px solid rgba(52,211,153,0.3)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Secure SSL
                  </span>
                </div>

                <form onSubmit={handleSubmit}>
                  <div style={{ marginBottom: '14px' }}>
                    <label htmlFor="login-email" style={styles.label}>
                      Email Address
                    </label>
                    <input
                      id="login-email"
                      className="buc-login-input"
                      type="email"
                      name="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={handleChange}
                      autoComplete="username"
                      spellCheck={false}
                      enterKeyHint="next"
                      required
                    />
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label htmlFor="login-password" style={{ ...styles.label, marginBottom: 0 }}>
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={switchToReset}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#F1D592',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer',
                        }}
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="login-password"
                        className="buc-login-input"
                        style={{ paddingRight: '62px' }}
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        placeholder="••••••••"
                        value={form.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        enterKeyHint="done"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: 'rgba(241,213,146,0.85)',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          padding: '4px 6px',
                        }}
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
                    disabled={loading}
                  >
                    {loading ? 'Signing in...' : 'Sign In →'}
                  </button>
                </form>

                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '14px',
                    borderTop: '1px solid rgba(241,213,146,0.12)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    fontSize: '12.5px',
                    color: 'rgba(251,246,238,0.6)',
                  }}
                >
                  <span>
                    New here?{' '}
                    <Link to="/register" style={{ color: '#E8B4A0', fontWeight: '600', textDecoration: 'none' }}>
                      Create Account
                    </Link>
                  </span>
                  <Link to="/" style={{ color: 'rgba(251,246,238,0.55)', textDecoration: 'none' }}>
                    ← Back to Home
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: '16px' }}>
                  <h2 style={{ color: '#F1D592', fontSize: '19px', fontWeight: '700', margin: 0 }}>
                    🔑 Reset via Email OTP
                  </h2>
                  <p style={{ color: 'rgba(251,246,238,0.62)', fontSize: '12.5px', marginTop: '4px', lineHeight: 1.45 }}>
                    {otpStep === 1
                      ? 'Enter your registered email to receive a 6-digit verification code.'
                      : `Enter the 6-digit OTP sent to ${resetEmail} and choose a new password.`}
                  </p>
                </div>

                {otpStep === 1 ? (
                  <form onSubmit={handleRequestOtp}>
                    <div style={{ marginBottom: '14px' }}>
                      <label htmlFor="reset-email" style={styles.label}>
                        Registered Email Address
                      </label>
                      <input
                        id="reset-email"
                        className="buc-login-input"
                        type="email"
                        name="resetEmail"
                        placeholder="user@example.com"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        autoComplete="username"
                        spellCheck={false}
                        enterKeyHint="send"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      style={{ ...styles.btn, opacity: otpLoading ? 0.7 : 1 }}
                      disabled={otpLoading}
                    >
                      {otpLoading ? 'Sending OTP...' : 'Send OTP to Email'}
                    </button>
                    <div style={{ marginTop: '12px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => setOtpStep(2)}
                        style={{ background: 'none', border: 'none', color: '#E8B4A0', fontSize: '12px', cursor: 'pointer', padding: 0 }}
                      >
                        Already have a 6-digit OTP? →
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtpAndReset}>
                    <div style={{ marginBottom: '12px' }}>
                      <label htmlFor="reset-otp" style={styles.label}>
                        6-Digit OTP Code
                      </label>
                      <input
                        id="reset-otp"
                        className="buc-login-input"
                        style={{ letterSpacing: '4px', fontSize: '16px', textAlign: 'center', fontWeight: '700', color: '#F1D592' }}
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="123456"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        required
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                      <div>
                        <label htmlFor="reset-new-password" style={styles.label}>
                          New Password
                        </label>
                        <input
                          id="reset-new-password"
                          className="buc-login-input"
                          type="password"
                          autoComplete="new-password"
                          placeholder="Min 8 chars"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="reset-confirm-password" style={styles.label}>
                          Confirm Password
                        </label>
                        <input
                          id="reset-confirm-password"
                          className="buc-login-input"
                          type="password"
                          autoComplete="new-password"
                          placeholder="Re-enter"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setOtpStep(1)}
                        style={{
                          flex: 1,
                          padding: '11px',
                          background: 'rgba(251,246,238,0.08)',
                          border: '1px solid rgba(251,246,238,0.16)',
                          borderRadius: '10px',
                          color: '#FBF6EE',
                          fontWeight: '600',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        ← Resend
                      </button>
                      <button
                        type="submit"
                        style={{ ...styles.btn, flex: 2, opacity: otpLoading ? 0.7 : 1 }}
                        disabled={otpLoading}
                      >
                        {otpLoading ? 'Resetting...' : 'Reset Password'}
                      </button>
                    </div>
                  </form>
                )}

                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '14px',
                    borderTop: '1px solid rgba(241,213,146,0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12.5px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setAuthMode('signin')}
                    style={{ background: 'none', border: 'none', color: '#F1D592', fontWeight: '600', cursor: 'pointer', padding: 0 }}
                  >
                    ← Back to Sign In
                  </button>
                  <span style={{ color: 'rgba(251,246,238,0.45)' }}>OTP valid 10 mins</span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
