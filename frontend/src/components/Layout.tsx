import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { getMyNotifications } from '../auth/api'
import { dashboardPathForUser } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import brandLogo from '../assets/brand/jengajamii-logo.webp'
import { FooterCommunityPanorama } from './Graphics'
import { useLanguage } from './languageContext'

const CURRENT_YEAR = new Date().getFullYear()

export function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link
      className={`brand ${inverted ? 'brand-inverted' : ''}`}
      to="/"
      aria-label="JengaJamii home"
    >
      <img
        src={brandLogo}
        alt="JengaJamii — Building stronger communities together"
        className="brand-logo-img"
      />
    </Link>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { user, loading, error, refresh } = useAuth()
  const { lang, setLang, t } = useLanguage()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!user) return
    let active = true
    getMyNotifications()
      .then((items) => {
        if (active) setUnreadCount(items.filter((item) => !item.read_at).length)
      })
      .catch(() => {
        if (active) setUnreadCount(0)
      })
    return () => {
      active = false
    }
  }, [user])

  const displayedUnreadCount = user ? unreadCount : 0
  const dashboardPath = user ? dashboardPathForUser(user) : '/login'
  const dashboardLabel =
    user?.role === 'administrator'
      ? 'Admin dashboard'
      : user?.role === 'organisation'
        ? 'Organisation dashboard'
        : t('nav.myAccount')

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="container nav-wrap">
          <Brand />
          <nav className="main-nav" aria-label="Main navigation">
            <NavLink to="/infrastructure">{t('nav.infrastructure')}</NavLink>
            <NavLink to="/aid">{t('nav.aid')}</NavLink>
            <NavLink to="/communities">{t('nav.explore')}</NavLink>
            <NavLink to="/impact">{t('nav.impact')}</NavLink>
            <NavLink to="/assistant">{t('nav.assistant')}</NavLink>
          </nav>
          <div className="nav-actions">
            <div className="lang-switcher" role="group" aria-label="Language">
              <button
                type="button"
                className={lang === 'en' ? 'is-active' : ''}
                onClick={() => setLang('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={lang === 'sw' ? 'is-active' : ''}
                onClick={() => setLang('sw')}
              >
                SW
              </button>
            </div>
            {user ? (
              <Link className="nav-login" to={dashboardPath}>
                <span>{dashboardLabel}</span>
                {displayedUnreadCount > 0 && (
                  <span className="nav-unread-badge" aria-label={`${displayedUnreadCount} unread notifications`}>
                    {displayedUnreadCount}
                  </span>
                )}
              </Link>
            ) : (
              <Link className="nav-login" to="/login">{loading ? 'Loading…' : t('nav.signIn')}</Link>
            )}
            <button
              type="button"
              className="nav-toggle"
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-nav"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              {mobileNavOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
        {mobileNavOpen && (
          <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
            <div className="container mobile-nav-links">
              <NavLink to="/infrastructure" onClick={() => setMobileNavOpen(false)}>{t('nav.infrastructure')}</NavLink>
              <NavLink to="/aid" onClick={() => setMobileNavOpen(false)}>{t('nav.aid')}</NavLink>
              <NavLink to="/communities" onClick={() => setMobileNavOpen(false)}>{t('nav.explore')}</NavLink>
              <NavLink to="/impact" onClick={() => setMobileNavOpen(false)}>{t('nav.impact')}</NavLink>
              <NavLink to="/assistant" onClick={() => setMobileNavOpen(false)}>{t('nav.assistant')}</NavLink>
              <NavLink to="/help" onClick={() => setMobileNavOpen(false)}>Help</NavLink>
              <NavLink to="/about" onClick={() => setMobileNavOpen(false)}>About</NavLink>
            </div>
          </nav>
        )}
      </header>
      {user?.must_change_password && (
        <div className="auth-alert" role="alert">
          <span>Your account is using a temporary password. Choose a new one to continue.</span>
          <Link to="/change-password">Change password</Link>
        </div>
      )}
      {error && (
        <div className="auth-alert" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void refresh()}>Retry</button>
        </div>
      )}
      <main>{children}</main>
      <footer className="footer">
        <div className="footer-panorama">
          <FooterCommunityPanorama />
        </div>
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand-col">
              <div className="footer-logo-badge">
                <Brand inverted />
              </div>
              <p className="footer-tagline">Building stronger communities together.</p>
              <p className="footer-slogan">REPORT. SUPPORT. BUILD.</p>
              <p className="disclaimer">
                Independent Kenyan civic technology platform. Not an emergency or official government reporting channel.
              </p>
            </div>
            <div>
              <h3>Modules</h3>
              <Link to="/infrastructure">Infrastructure Watch</Link>
              <Link to="/infrastructure/report">Report an Issue</Link>
              <Link to="/aid">Community Aid</Link>
              <Link to="/communities">Explore Communities</Link>
            </div>
            <div>
              <h3>Platform</h3>
              <Link to="/impact">Impact &amp; Activity</Link>
              <Link to="/assistant">AI Assistant</Link>
              <Link to="/help">Help &amp; FAQs</Link>
              <Link to="/about">About JengaJamii</Link>
            </div>
            <div>
              <h3>Get involved</h3>
              {user ? (
                <Link to={dashboardPath}>{dashboardLabel}</Link>
              ) : (
                <>
                  <Link to="/login">Sign in</Link>
                  <Link to="/register">Create a citizen account</Link>
                </>
              )}
              <a href="mailto:hello@jengajamii.org">hello@jengajamii.org</a>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {CURRENT_YEAR} JengaJamii. Independent community platform.</span>
            <span>English · Kiswahili</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
