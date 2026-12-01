import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider } from './auth/AuthContext'
import {
  confirmPasswordReset,
  formatApiError,
  registerCitizen,
  requestPasswordReset,
} from './auth/api'
import { useAuth } from './auth/useAuth'
import './App.css'

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="JengaJamii home">
      <span className="brand-mark" aria-hidden="true">JJ</span>
      <span>JengaJamii</span>
    </Link>
  )
}

function Layout({ children }: { children: ReactNode }) {
  const { user, loading, error, refresh } = useAuth()

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="container nav-wrap">
          <Brand />
          <nav className="main-nav" aria-label="Main navigation">
            <Link to="/infrastructure">Infrastructure Watch</Link>
            <Link to="/aid">Community Aid</Link>
            <Link to="/about">About</Link>
          </nav>
          {user ? (
            <Link className="nav-login" to="/dashboard">My account</Link>
          ) : (
            <Link className="nav-login" to="/login">{loading ? 'Loading…' : 'Sign in'}</Link>
          )}
        </div>
      </header>
      {error && (
        <div className="auth-alert" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void refresh()}>Retry</button>
        </div>
      )}
      <main>{children}</main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <Brand />
            <p className="footer-tagline">Building stronger communities together.</p>
            <p className="disclaimer">Independent community platform. Not an emergency or official government reporting channel.</p>
          </div>
          <div>
            <h3>Platform</h3>
            <Link to="/infrastructure">Infrastructure Watch</Link>
            <Link to="/aid">Community Aid</Link>
            <Link to="/about">About JengaJamii</Link>
          </div>
          <div>
            <h3>Get involved</h3>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Create an account</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function HomePage() {
  return (
    <Layout>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">REPORT. SUPPORT. BUILD.</p>
            <h1>Community action for stronger communities.</h1>
            <p className="hero-lead">
              Report infrastructure concerns, support verified community initiatives
              and help turn local needs into meaningful action.
            </p>
            <div className="hero-actions">
              <Link className="button button-orange" to="/infrastructure/report">Report an Issue</Link>
              <Link className="button button-outline" to="/aid">Support a Community</Link>
            </div>
            <p className="independent-note">Independent community platform · English · Kiswahili</p>
          </div>
          <CommunityVisual />
        </div>
      </section>

      <section className="pillars" aria-labelledby="pillars-heading">
        <div className="container">
          <p className="eyebrow">ONE SHARED PURPOSE</p>
          <h2 id="pillars-heading">Report. Support. Build.</h2>
          <div className="pillar-grid">
            <article className="pillar-card">
              <span className="pillar-number">01</span>
              <div className="pillar-icon" aria-hidden="true">R</div>
              <h3>REPORT</h3>
              <p className="pillar-name">Infrastructure Watch</p>
              <p>Give communities a voice by documenting neglected or damaged public infrastructure.</p>
              <Link className="text-link" to="/infrastructure">Explore reports →</Link>
            </article>
            <article className="pillar-card">
              <span className="pillar-number">02</span>
              <div className="pillar-icon" aria-hidden="true">S</div>
              <h3>SUPPORT</h3>
              <p className="pillar-name">Community Aid</p>
              <p>Extend a helping hand through verified organisations and transparent campaigns.</p>
              <Link className="text-link" to="/aid">Discover campaigns →</Link>
            </article>
            <article className="pillar-card">
              <span className="pillar-number">03</span>
              <div className="pillar-icon" aria-hidden="true">B</div>
              <h3>BUILD</h3>
              <p className="pillar-name">Stronger Communities</p>
              <p>Create lasting change through coordinated action, accountability and shared progress.</p>
              <Link className="text-link" to="/about">Learn how it works →</Link>
            </article>
          </div>
        </div>
      </section>

      <section className="callout">
        <div className="container callout-grid">
          <div>
            <p className="eyebrow">COMMUNITY-DRIVEN. TRANSPARENT.</p>
            <h2>Local concerns deserve clear action and public accountability.</h2>
          </div>
          <Link className="button button-white" to="/register">Join JengaJamii</Link>
        </div>
      </section>
    </Layout>
  )
}

function CommunityVisual() {
  return (
    <div className="community-visual" aria-label="Community members working together">
      <div className="visual-sky"></div>
      <div className="visual-road"></div>
      <div className="visual-building school">Community School</div>
      <div className="visual-building health">Health Facility</div>
      <div className="visual-tree tree-one"></div>
      <div className="visual-tree tree-two"></div>
      <div className="community-person person-one"><span></span></div>
      <div className="community-person person-two"><span></span></div>
      <div className="community-person person-three"><span></span></div>
      <div className="visual-status">
        <span className="status-dot"></span>
        <div>
          <strong>Local voices</strong>
          <small>Creating visible change</small>
        </div>
      </div>
    </div>
  )
}

function ModulePage({ title, description }: { title: string; description: string }) {
  return (
    <Layout>
      <section className="module-hero">
        <div className="container narrow">
          <p className="eyebrow">JENGAJAMII PLATFORM</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </section>
    </Layout>
  )
}

function SimplePage({ title, description }: { title: string; description: string }) {
  return (
    <Layout>
      <section className="module-hero">
        <div className="container narrow">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </section>
    </Layout>
  )
}

function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate('/dashboard')
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <section className="auth-section">
        <div className="auth-card">
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Sign in</h1>
          <p className="auth-intro">Sign in to manage your JengaJamii activity.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <form onSubmit={handleSubmit}>
            <label>
              Email address
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <button className="button button-orange auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p className="auth-switch"><Link to="/forgot-password">Forgot your password?</Link></p>
          <p className="auth-switch">New to JengaJamii? <Link to="/register">Create a citizen account</Link></p>
        </div>
      </section>
    </Layout>
  )
}

function RegisterPage() {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    password: '',
    password_confirm: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await registerCitizen({ ...form, email: form.email.trim() })
      setCreated(true)
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <section className="auth-section">
        <div className="auth-card auth-card-wide">
          <p className="eyebrow">JOIN YOUR COMMUNITY</p>
          <h1>Create a citizen account</h1>
          <p className="auth-intro">Your account lets you report community issues and track your activity.</p>
          {created ? (
            <div className="form-success" role="status">
              <strong>Account created.</strong>
              <p>You can now sign in with your email and password.</p>
              <Link className="button button-orange" to="/login">Continue to sign in</Link>
            </div>
          ) : (
            <>
              {error && <p className="form-error" role="alert">{error}</p>}
              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <label>
                    First name
                    <input
                      name="first_name"
                      autoComplete="given-name"
                      required
                      value={form.first_name}
                      onChange={(event) => updateField('first_name', event.target.value)}
                    />
                  </label>
                  <label>
                    Last name
                    <input
                      name="last_name"
                      autoComplete="family-name"
                      required
                      value={form.last_name}
                      onChange={(event) => updateField('last_name', event.target.value)}
                    />
                  </label>
                </div>
                <label>
                  Email address
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={(event) => updateField('email', event.target.value)}
                  />
                </label>
                <label>
                  Phone number <span className="optional-label">(optional)</span>
                  <input
                    type="tel"
                    name="phone_number"
                    autoComplete="tel"
                    value={form.phone_number}
                    onChange={(event) => updateField('phone_number', event.target.value)}
                  />
                </label>
                <div className="form-row">
                  <label>
                    Password
                    <input
                      type="password"
                      name="password"
                      autoComplete="new-password"
                      required
                      value={form.password}
                      onChange={(event) => updateField('password', event.target.value)}
                    />
                  </label>
                  <label>
                    Confirm password
                    <input
                      type="password"
                      name="password_confirm"
                      autoComplete="new-password"
                      required
                      value={form.password_confirm}
                      onChange={(event) => updateField('password_confirm', event.target.value)}
                    />
                  </label>
                </div>
                <p className="password-hint">Use a unique password with at least 8 characters.</p>
                <button className="button button-orange auth-submit" type="submit" disabled={submitting}>
                  {submitting ? 'Creating account…' : 'Create account'}
                </button>
              </form>
              <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
            </>
          )}
        </div>
      </section>
    </Layout>
  )
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <section className="auth-section">
        <div className="auth-card">
          <p className="eyebrow">ACCOUNT RECOVERY</p>
          <h1>Reset your password</h1>
          {sent ? (
            <div className="form-success" role="status">
              <p>If an account exists for that email, a password reset link has been sent.</p>
              <Link className="text-link" to="/login">Back to sign in</Link>
            </div>
          ) : (
            <>
              <p className="auth-intro">Enter the email address linked to your account.</p>
              {error && <p className="form-error" role="alert">{error}</p>}
              <form onSubmit={handleSubmit}>
                <label>
                  Email address
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <button className="button button-orange auth-submit" type="submit" disabled={submitting}>
                  {submitting ? 'Sending…' : 'Send reset link'}
                </button>
              </form>
              <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
            </>
          )}
        </div>
      </section>
    </Layout>
  )
}

function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const uid = searchParams.get('uid') ?? ''
  const token = searchParams.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [complete, setComplete] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await confirmPasswordReset({
        uid,
        token,
        password,
        password_confirm: passwordConfirm,
      })
      setComplete(true)
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <section className="auth-section">
        <div className="auth-card">
          <p className="eyebrow">ACCOUNT RECOVERY</p>
          <h1>Choose a new password</h1>
          {complete ? (
            <div className="form-success" role="status">
              <p>Your password has been reset. You can now sign in.</p>
              <Link className="button button-orange" to="/login">Continue to sign in</Link>
            </div>
          ) : !uid || !token ? (
            <div className="form-error" role="alert">
              This password reset link is incomplete. Request a new link to continue.
              <p><Link to="/forgot-password">Request another reset link</Link></p>
            </div>
          ) : (
            <>
              <p className="auth-intro">Choose a strong password that you have not used before.</p>
              {error && <p className="form-error" role="alert">{error}</p>}
              <form onSubmit={handleSubmit}>
                <label>
                  New password
                  <input
                    type="password"
                    name="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </label>
                <label>
                  Confirm new password
                  <input
                    type="password"
                    name="password_confirm"
                    autoComplete="new-password"
                    required
                    value={passwordConfirm}
                    onChange={(event) => setPasswordConfirm(event.target.value)}
                  />
                </label>
                <button className="button button-orange auth-submit" type="submit" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Set new password'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </Layout>
  )
}

function AccountDashboard() {
  const { user, logout, updateProfile } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(() => ({
    first_name: user?.first_name ?? '',
    last_name: user?.last_name ?? '',
    phone_number: user?.phone_number ?? '',
  }))
  const [error, setError] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSaved, setProfileSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)

  if (!user) return <Navigate to="/login" replace />

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileError(null)
    setProfileSaved(false)
    setSavingProfile(true)
    try {
      await updateProfile(profile)
      setProfileSaved(true)
    } catch (reason) {
      setProfileError(formatApiError(reason))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleSignOut() {
    setError(null)
    setSubmitting(true)
    try {
      await logout()
      navigate('/')
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <section className="account-section">
        <div className="container account-panel">
          <p className="eyebrow">YOUR JENGAJAMII ACCOUNT</p>
          <h1>Welcome, {user.first_name}</h1>
          <p className="account-lead">Your account is ready. More dashboard tools will appear as the platform workflows are added.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="profile-editor">
            <h2>Edit profile</h2>
            {profileError && <p className="form-error" role="alert">{profileError}</p>}
            {profileSaved && <p className="profile-saved" role="status">Profile updated.</p>}
            <form className="profile-form" onSubmit={handleProfileSubmit}>
              <div className="form-row">
                <label>
                  First name
                  <input
                    autoComplete="given-name"
                    required
                    value={profile.first_name}
                    onChange={(event) => setProfile((current) => ({ ...current, first_name: event.target.value }))}
                  />
                </label>
                <label>
                  Last name
                  <input
                    autoComplete="family-name"
                    required
                    value={profile.last_name}
                    onChange={(event) => setProfile((current) => ({ ...current, last_name: event.target.value }))}
                  />
                </label>
              </div>
              <label>
                Phone number <span className="optional-label">(optional)</span>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={profile.phone_number}
                  onChange={(event) => setProfile((current) => ({ ...current, phone_number: event.target.value }))}
                />
              </label>
              <button className="button button-orange" type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving profile…' : 'Save profile'}
              </button>
            </form>
          </div>
          <dl className="account-details">
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Account type</dt><dd>{user.role.replace('_', ' ')}</dd></div>
            {user.phone_number && <div><dt>Phone</dt><dd>{user.phone_number}</dd></div>}
          </dl>
          <button className="button button-outline" type="button" onClick={() => void handleSignOut()} disabled={submitting}>
            {submitting ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </section>
    </Layout>
  )
}

function ProtectedAccountRoute() {
  const { user, loading } = useAuth()
  if (loading) {
    return <Layout><div className="container loading-state" role="status">Loading your account…</div></Layout>
  }
  if (!user) return <Navigate to="/login" replace />
  return <AccountDashboard />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/infrastructure"
        element={<ModulePage title="Infrastructure Watch" description="Document damaged or neglected public infrastructure and follow approved reports as they progress." />}
      />
      <Route
        path="/infrastructure/report"
        element={<SimplePage title="Report an issue" description="Report submission will be available when Infrastructure Watch is implemented." />}
      />
      <Route
        path="/aid"
        element={<ModulePage title="Community Aid" description="Explore assistance campaigns submitted by verified organisations in the JengaJamii community." />}
      />
      <Route
        path="/about"
        element={<SimplePage title="About JengaJamii" description="JengaJamii helps communities report needs, coordinate assistance and strengthen accountability." />}
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/dashboard" element={<ProtectedAccountRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
