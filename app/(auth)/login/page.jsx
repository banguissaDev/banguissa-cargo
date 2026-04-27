'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mail, Lock, Eye, EyeOff, ArrowRight, Zap } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const supabase = createClient()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({ email, password })
      if (authErr) throw authErr

      // Fetch role for redirect
      const { data: { user } } = await supabase.auth.getUser()
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      const role = profile?.role
      router.push(
        role === 'admin' || role === 'superadmin' ? '/admin/dashboard' : '/shipments'
      )
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setGoogleLoading(true)
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (err) { setError(err.message); setGoogleLoading(false) }
  }

  const handleSAML = () => {
    window.location.href = '/auth/saml'
  }

  return (
    <div className="auth-root">
      {/* ── Left Hero ── */}
      <div className="auth-hero">
        <div className="auth-hero-bg" />
        <div className="auth-hero-grid" />
        <div className="auth-hero-glow" />
        <div className="auth-hero-content animate-fade-in">
          <div className="auth-hero-logo">
            <div className="auth-hero-logo-icon">
              <Zap size={22} strokeWidth={2.5} />
            </div>
            <span className="auth-hero-logo-name">Banguissa</span>
          </div>
          <h1 className="auth-hero-tagline">
            Track your shipments<br />
            with <span>confidence</span>
          </h1>
          <p className="auth-hero-desc">
            The premium industrial gateway for global cargo logistics
            and real-time enterprise supply chain management.
          </p>
          <div className="auth-hero-stats">
            <div>
              <div className="auth-hero-stat-value">1.2M+</div>
              <div className="auth-hero-stat-label">Shipments Tracked</div>
            </div>
            <div>
              <div className="auth-hero-stat-value">99.9%</div>
              <div className="auth-hero-stat-label">Accuracy Rate</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right Form ── */}
      <div className="auth-form-panel">
        <div className="auth-form-body">
          <div className="auth-welcome">
            <h2 className="auth-welcome-title">Welcome Back</h2>
            <p className="auth-welcome-sub">Access your logistics dashboard to manage active routes.</p>
          </div>

          <form className="auth-form" onSubmit={handleLogin}>
            {error && <div className="auth-error">{error}</div>}

            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
              <div className="form-input-icon">
                <span className="input-icon"><Mail size={15} /></span>
                <input
                  id="login-email"
                  className="form-input"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <div className="auth-form-row-between">
                <label className="form-label" htmlFor="login-password">Password</label>
                <span className="auth-forgot" onClick={() => router.push('/forgot-password')}>
                  Forgot password?
                </span>
              </div>
              <div className="form-input-icon">
                <span className="input-icon"><Lock size={15} /></span>
                <input
                  id="login-password"
                  className="form-input"
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <span className="input-icon-right" onClick={() => setShowPass(!showPass)}>
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </span>
              </div>
            </div>

            {/* Remember */}
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
              />
              Remember this device for 30 days
            </label>

            {/* Submit */}
            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading ? 'Signing in…' : <><span>Sign In</span><ArrowRight size={16} /></>}
            </button>
          </form>

          {/* SSO */}
          <div className="auth-sso-section">
            <div className="divider-label">Enterprise SSO</div>
            <div className="auth-sso-buttons">
              <button
                id="google-sso-btn"
                className="auth-sso-btn"
                onClick={handleGoogle}
                disabled={googleLoading}
                type="button"
              >
                <svg width="16" height="16" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Google
              </button>
              <button
                id="saml-sso-btn"
                className="auth-sso-btn"
                onClick={handleSAML}
                type="button"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="8" cy="8" r="3"/><path d="M8 11v7"/><path d="m11 13 5 3-5 3"/>
                </svg>
                SAML
              </button>
            </div>
          </div>

          <p className="auth-switch" style={{ marginTop: '24px' }}>
            New to Banguissa?{' '}
            <Link href="/register" className="auth-contact-link">
              Create an account
            </Link>
          </p>
        </div>

        <footer className="auth-footer">
          <div className="auth-footer-links">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/support">Support</Link>
          </div>
        </footer>
      </div>
    </div>
  )
}
