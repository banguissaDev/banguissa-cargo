'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mail, Lock, Eye, EyeOff, User, Building2, Zap, ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import '../auth.css'

export default function RegisterPage() {
  const supabase = createClient()
  const router = useRouter()

  const [form, setForm] = useState({ fullName: '', company: '', email: '', password: '', confirm: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return }
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return }

    setLoading(true)
    try {
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.fullName, company: form.company } },
      })
      if (signUpErr) throw signUpErr

      // Insert profile row
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: form.fullName,
          company: form.company,
          role: 'client',
        })
      }
      setSuccess(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="auth-root">
        <div className="auth-hero">
          <div className="auth-hero-bg" /><div className="auth-hero-grid" /><div className="auth-hero-glow" />
          <div className="auth-hero-content animate-fade-in">
            <div className="auth-hero-logo">
              <div className="auth-hero-logo-icon"><Zap size={22} strokeWidth={2.5} /></div>
              <span className="auth-hero-logo-name">Banguissa</span>
            </div>
            <h1 className="auth-hero-tagline">Track your shipments<br />with <span>confidence</span></h1>
            <p className="auth-hero-desc">The premium industrial gateway for global cargo logistics.</p>
            <div className="auth-hero-stats">
              <div><div className="auth-hero-stat-value">1.2M+</div><div className="auth-hero-stat-label">Shipments Tracked</div></div>
              <div><div className="auth-hero-stat-value">99.9%</div><div className="auth-hero-stat-label">Accuracy Rate</div></div>
            </div>
          </div>
        </div>
        <div className="auth-form-panel">
          <div className="auth-form-body" style={{ textAlign: 'center', gap: '16px' }}>
            <div style={{ fontSize: 56, marginBottom: 8 }}>✅</div>
            <h2 className="auth-welcome-title">Check your email</h2>
            <p className="auth-welcome-sub">We've sent a confirmation link to <strong>{form.email}</strong>. Click it to activate your account.</p>
            <Link href="/login" className="btn btn-accent" style={{ marginTop: 24, display: 'inline-flex' }}>
              Back to Sign In <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-root">
      <div className="auth-hero">
        <div className="auth-hero-bg" /><div className="auth-hero-grid" /><div className="auth-hero-glow" />
        <div className="auth-hero-content animate-fade-in">
          <div className="auth-hero-logo">
            <div className="auth-hero-logo-icon"><Zap size={22} strokeWidth={2.5} /></div>
            <span className="auth-hero-logo-name">Banguissa</span>
          </div>
          <h1 className="auth-hero-tagline">Track your shipments<br />with <span>confidence</span></h1>
          <p className="auth-hero-desc">The premium industrial gateway for global cargo logistics and real-time enterprise supply chain management.</p>
          <div className="auth-hero-stats">
            <div><div className="auth-hero-stat-value">1.2M+</div><div className="auth-hero-stat-label">Shipments Tracked</div></div>
            <div><div className="auth-hero-stat-value">99.9%</div><div className="auth-hero-stat-label">Accuracy Rate</div></div>
          </div>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-form-body">
          <div className="auth-welcome">
            <h2 className="auth-welcome-title">Create Account</h2>
            <p className="auth-welcome-sub">Start tracking your global shipments today.</p>
          </div>

          <form className="auth-form" onSubmit={handleRegister}>
            {error && <div className="auth-error">{error}</div>}

            <div className="auth-register-row">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">Full Name</label>
                <div className="form-input-icon">
                  <span className="input-icon"><User size={15} /></span>
                  <input id="reg-name" className="form-input" type="text" placeholder="Alex Thompson"
                    value={form.fullName} onChange={set('fullName')} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-company">Company</label>
                <div className="form-input-icon">
                  <span className="input-icon"><Building2 size={15} /></span>
                  <input id="reg-company" className="form-input" type="text" placeholder="AfriMarket Group"
                    value={form.company} onChange={set('company')} />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email Address</label>
              <div className="form-input-icon">
                <span className="input-icon"><Mail size={15} /></span>
                <input id="reg-email" className="form-input" type="email" placeholder="name@company.com"
                  value={form.email} onChange={set('email')} required autoComplete="email" />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Password</label>
              <div className="form-input-icon">
                <span className="input-icon"><Lock size={15} /></span>
                <input id="reg-password" className="form-input" type={showPass ? 'text' : 'password'}
                  placeholder="Min. 8 characters" value={form.password} onChange={set('password')}
                  required autoComplete="new-password" />
                <span className="input-icon-right" onClick={() => setShowPass(!showPass)}>
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
              <div className="form-input-icon">
                <span className="input-icon"><Lock size={15} /></span>
                <input id="reg-confirm" className="form-input" type="password"
                  placeholder="Repeat password" value={form.confirm} onChange={set('confirm')}
                  required autoComplete="new-password" />
              </div>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? 'Creating account…' : <><span>Create Account</span><ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <Link href="/login" className="auth-contact-link">Sign In</Link>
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
