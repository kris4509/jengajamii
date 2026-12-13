import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { ReactNode } from 'react'
import type * as Leaflet from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { AuthProvider } from './auth/AuthContext'
import {
  createCampaignContribution,
  createCampaign,
  createOrganisationApplication,
  confirmPasswordReset,
  formatApiError,
  getAuditEvents,
  getCampaignCategories,
  getCampaignReviewQueue,
  getCitizenInfrastructureReports,
  getCounties,
  getInfrastructureCategories,
  getInfrastructureModerationReports,
  getMyCampaigns,
  getMyContributions,
  getMyNotifications,
  getOrganisationContributions,
  getOrganisationApplication,
  getOrganisationReviewQueue,
  getPublicCampaign,
  getPublicCampaigns,
  getPublicInfrastructureReport,
  getPublicInfrastructureReports,
  getVerifiedOrganisations,
  getSubCounties,
  getWards,
  publishInfrastructureReport,
  registerCitizen,
  reviewCampaign,
  reviewOrganisationApplication,
  requestPasswordReset,
  submitCampaign,
  submitInfrastructureReport,
  transitionInfrastructureReportStatus,
  updateCampaign,
  updateOrganisationContributionStatus,
  updateOrganisationApplication,
  markNotificationRead,
  withdrawContribution,
  sendAssistantMessage,
} from './auth/api'
import type {
  AuditEvent,
  Campaign,
  CampaignCategory,
  CampaignInput,
  CampaignReviewItem,
  CitizenContribution,
  CitizenInfrastructureReport,
  ContributionInput,
  ContributionStatus,
  ContributionType,
  CountyOption,
  CreatedInfrastructureReport,
  InfrastructureModerationReport,
  InfrastructureReportFilters,
  InfrastructureReportStatus,
  InfrastructureCategory,
  OrganisationApplication,
  OrganisationApplicationInput,
  OrganisationContribution,
  OrganisationReviewApplication,
  PublicCampaign,
  PublicOrganisation,
  PublicInfrastructureReport,
  SubCountyOption,
  WardOption,
  AssistantLanguage,
  AssistantTask,
  UserNotification,
} from './auth/api'
import { useAuth } from './auth/useAuth'
import { LanguageProvider } from './components/Language'
import { useLanguage } from './components/languageContext'
import { ToastProvider } from './components/Toast'
import { useToast } from './components/toastContext'
import brandLogo from './assets/brand/jengajamii-logo.webp'
import {
  CommunityCategoryPhoto,
  CommunityExploreArtwork,
  CommunityImpactIllustration,
  CommunityAidIllustration,
  EmptyStateIllustration,
  FooterCommunityPanorama,
  HeroCommunityIllustration,
  InfrastructureWatchIllustration,
  OrganisationIdentityMark,
  PillarIcon,
} from './components/Graphics'
import './App.css'

const MAX_REPORT_IMAGES = 5
const CURRENT_YEAR = new Date().getFullYear()
const MAX_REPORT_IMAGE_SIZE_BYTES = 5 * 1024 * 1024
const REPORT_IMAGE_FORMATS = ['image/jpeg', 'image/png', 'image/webp']
type LeafletModule = typeof import('leaflet')

function Brand({ inverted = false }: { inverted?: boolean }) {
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

function Layout({ children }: { children: ReactNode }) {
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
              <Link className="nav-login" to="/dashboard">
                <span>{t('nav.myAccount')}</span>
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
                <Link to="/dashboard">My account dashboard</Link>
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

function HomePage() {
  const { t } = useLanguage()
  const [recentReports, setRecentReports] = useState<PublicInfrastructureReport[]>([])
  const [activeCampaigns, setActiveCampaigns] = useState<PublicCampaign[]>([])
  const [verifiedOrgsCount, setVerifiedOrgsCount] = useState(0)
  const [loadingFeed, setLoadingFeed] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      getPublicInfrastructureReports().catch(() => [] as PublicInfrastructureReport[]),
      getPublicCampaigns().catch(() => [] as PublicCampaign[]),
      getVerifiedOrganisations().catch(() => [] as PublicOrganisation[]),
    ])
      .then(([reports, campaigns, orgs]) => {
        if (!active) return
        setRecentReports(reports)
        setActiveCampaigns(campaigns)
        setVerifiedOrgsCount(orgs.length)
      })
      .finally(() => {
        if (active) setLoadingFeed(false)
      })

    return () => {
      active = false
    }
  }, [])

  const fulfilledCount = activeCampaigns.reduce(
    (sum, campaign) => sum + campaign.fulfilled_contribution_count,
    0,
  )

  return (
    <Layout>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{t('hero.eyebrow')}</p>
            <h1>{t('hero.title')}</h1>
            <p className="hero-lead">{t('hero.lead')}</p>
            <div className="hero-actions">
              <Link className="button button-orange" to="/infrastructure/report">{t('hero.ctaReport')}</Link>
              <Link className="button button-outline" to="/aid">{t('hero.ctaSupport')}</Link>
            </div>
            <div className="hero-trust-row">
              <span>Independent civic platform</span>
              <span>Verified organisations</span>
              <span>English &amp; Kiswahili</span>
            </div>
          </div>
          <HeroCommunityIllustration />
        </div>
      </section>

      {/* 1. Infrastructure Watch Showcase */}
      <section className="home-module home-module-infra" aria-labelledby="home-infra-heading">
        <div className="container home-module-grid">
          <div className="home-module-copy">
            <p className="eyebrow eyebrow-teal">01 · INFRASTRUCTURE WATCH</p>
            <h2 id="home-infra-heading">Document local roads, drainage, schools and public facilities.</h2>
            <p>
              Residents submit structured reports with Kenyan ward locations, map coordinates,
              and photo evidence. Field verifiers and administrators review every submission
              before verified reports are published to the community map.
            </p>
            <div className="module-tag-row">
              <span className="module-tag tag-teal">Ward &amp; GPS mapping</span>
              <span className="module-tag tag-teal">Verified status lifecycle</span>
              <span className="module-tag tag-teal">Privacy-first publishing</span>
            </div>
            <div className="hero-actions">
              <Link className="button button-navy" to="/infrastructure">Explore public reports</Link>
              <Link className="button button-outline" to="/infrastructure/report">Submit a report</Link>
            </div>
          </div>
          <div className="home-module-visual">
            <InfrastructureWatchIllustration />
          </div>
        </div>
      </section>

      {/* 2. Community Aid Showcase */}
      <section className="home-module home-module-aid" aria-labelledby="home-aid-heading">
        <div className="container home-module-grid home-module-grid-reverse">
          <div className="home-module-visual">
            <CommunityAidIllustration />
          </div>
          <div className="home-module-copy">
            <p className="eyebrow eyebrow-green">02 · COMMUNITY AID</p>
            <h2 id="home-aid-heading">Support verified organisations with transparent campaigns.</h2>
            <p>
              Every organisation and campaign is reviewed by administrators before going public.
              Offer monetary pledges, goods, services, or volunteer time and coordinate directly
              with the organisation—JengaJamii never holds or processes funds.
            </p>
            <div className="module-tag-row">
              <span className="module-tag tag-green">Verified organisations only</span>
              <span className="module-tag tag-green">KES &amp; non-cash needs</span>
              <span className="module-tag tag-green">Direct coordination</span>
            </div>
            <div className="hero-actions">
              <Link className="button button-green" to="/aid">Discover campaigns</Link>
              <Link className="button button-outline" to="/communities">Explore communities</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How JengaJamii Works */}
      <section className="pillars" aria-labelledby="pillars-heading">
        <div className="container">
          <p className="eyebrow">HOW JENGAJAMII WORKS</p>
          <h2 id="pillars-heading">Report. Support. Build.</h2>
          <div className="pillar-grid">
            <article className="pillar-card">
              <span className="pillar-number">01</span>
              <PillarIcon kind="report" />
              <h3>REPORT</h3>
              <p className="pillar-name">Give communities a voice</p>
              <p>Submit clear infrastructure concerns with ward details and photos. Follow every review step privately in your dashboard.</p>
              <Link className="text-link" to="/infrastructure">Open Infrastructure Watch →</Link>
            </article>
            <article className="pillar-card">
              <span className="pillar-number">02</span>
              <PillarIcon kind="support" />
              <h3>SUPPORT</h3>
              <p className="pillar-name">Extend a helping hand</p>
              <p>Connect with administrator-verified organisations through approved campaigns for supplies, volunteers, or direct pledges.</p>
              <Link className="text-link" to="/aid">Browse Community Aid →</Link>
            </article>
            <article className="pillar-card">
              <span className="pillar-number">03</span>
              <PillarIcon kind="build" />
              <h3>BUILD</h3>
              <p className="pillar-name">Create lasting change</p>
              <p>Track verified reports, organisation-reported campaign fulfilment, and public activity across counties.</p>
              <Link className="text-link" to="/impact">View community impact →</Link>
            </article>
          </div>
        </div>
      </section>

      {/* 4. Recent Community Reports */}
      <section className="home-feed-section home-feed-infra" aria-labelledby="recent-reports-heading">
        <div className="container">
          <div className="home-feed-header">
            <div>
              <p className="eyebrow eyebrow-teal">RECENT COMMUNITY REPORTS</p>
              <h2 id="recent-reports-heading">Latest verified &amp; published issues</h2>
            </div>
            <Link className="text-link" to="/infrastructure">View all reports →</Link>
          </div>
          {loadingFeed ? (
            <div className="skeleton-grid">
              <div className="skeleton-card" />
              <div className="skeleton-card" />
              <div className="skeleton-card" />
            </div>
          ) : recentReports.length === 0 ? (
            <EmptyStateIllustration
              variant="reports"
              title="No published reports yet"
              description="Reports appear here after field verification and administrator publication. Submit a concern to start the review process."
              action={<Link className="button button-orange" to="/infrastructure/report">Report an Issue</Link>}
            />
          ) : (
            <div className="home-card-grid">
              {recentReports.slice(0, 3).map((report) => (
                <article className="home-report-card" key={report.id}>
                  <CommunityCategoryPhoto category={report.category_name} />
                  <div className="home-card-meta">
                    <span className={`status-pill status-${report.status}`}>{report.status.replace('_', ' ')}</span>
                    <span className="report-ref">{report.reference}</span>
                  </div>
                  <h3><Link to={`/infrastructure/reports/${report.id}`}>{report.title}</Link></h3>
                  <p>{report.description.slice(0, 120)}{report.description.length > 120 ? '…' : ''}</p>
                  <div className="home-card-foot">
                    <span>{report.category_name}</span>
                    <span>{report.county_name ?? report.location_detail ?? 'Kenya'}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Active Support Campaigns */}
      <section className="home-feed-section home-feed-aid" aria-labelledby="active-campaigns-heading">
        <div className="container">
          <div className="home-feed-header">
            <div>
              <p className="eyebrow eyebrow-green">ACTIVE SUPPORT CAMPAIGNS</p>
              <h2 id="active-campaigns-heading">Verified community initiatives</h2>
            </div>
            <Link className="text-link" to="/aid">View all campaigns →</Link>
          </div>
          {loadingFeed ? (
            <div className="skeleton-grid">
              <div className="skeleton-card" />
              <div className="skeleton-card" />
              <div className="skeleton-card" />
            </div>
          ) : activeCampaigns.length === 0 ? (
            <EmptyStateIllustration
              variant="campaigns"
              title="No active campaigns published yet"
              description="Approved campaigns from verified community organisations will appear here once published."
              action={<Link className="button button-green" to="/communities">Explore verified communities</Link>}
            />
          ) : (
            <div className="home-card-grid">
              {activeCampaigns.slice(0, 3).map((campaign) => {
                const target = campaign.target_amount ? Number(campaign.target_amount) : 0
                const fulfilled = Number(campaign.fulfilled_monetary_amount || 0)
                const progressPct = target > 0 ? Math.min(100, Math.round((fulfilled / target) * 100)) : 0
                return (
                  <article className="home-campaign-card" key={campaign.id}>
                    <CommunityCategoryPhoto category={campaign.category_name} />
                    <div className="home-card-meta">
                      <span className="aid-badge">{campaign.category_name}</span>
                      <span>{campaign.county_name ?? 'Kenya-wide'}</span>
                    </div>
                    <h3><Link to={`/aid/campaigns/${campaign.id}`}>{campaign.title}</Link></h3>
                    <p>{campaign.summary}</p>
                    {target > 0 && (
                      <div className="progress-block">
                        <div className="progress-track" aria-hidden="true">
                          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
                        </div>
                        <small>
                          KES {fulfilled.toLocaleString()} fulfilled of KES {target.toLocaleString()} ({progressPct}%)
                        </small>
                      </div>
                    )}
                    <div className="home-card-foot">
                      <span>{campaign.organisation_name}</span>
                      <span>{campaign.fulfilled_contribution_count} fulfilled</span>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* 6. Community Impact and Statistics */}
      <section className="home-stats-section" aria-labelledby="home-stats-heading">
        <div className="container">
          <div className="home-stats-header">
            <p className="eyebrow">COMMUNITY IMPACT &amp; STATISTICS</p>
            <h2 id="home-stats-heading">Live, verifiable platform activity</h2>
          </div>
          <div className="home-stats-grid">
            <div className="home-stat-tile stat-teal">
              <strong>{recentReports.length}</strong>
              <span>Published infrastructure reports</span>
            </div>
            <div className="home-stat-tile stat-green">
              <strong>{activeCampaigns.length}</strong>
              <span>Approved aid campaigns</span>
            </div>
            <div className="home-stat-tile stat-navy">
              <strong>{verifiedOrgsCount}</strong>
              <span>Verified community organisations</span>
            </div>
            <div className="home-stat-tile stat-orange">
              <strong>{fulfilledCount}</strong>
              <span>Organisation-reported fulfilled offers</span>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Call to Action */}
      <section className="callout">
        <div className="container callout-grid">
          <div>
            <p className="eyebrow">YOUR COMMUNITY. YOUR VOICE. YOUR IMPACT.</p>
            <h2>Local concerns deserve clear action and public accountability.</h2>
          </div>
          <div className="callout-actions">
            <Link className="button button-orange" to="/register">Join JengaJamii</Link>
            <Link className="button button-white" to="/assistant">Try AI Assistant</Link>
          </div>
        </div>
      </section>
    </Layout>
  )
}

function AboutPage() {
  return (
    <Layout>
      <section className="module-hero">
        <div className="container home-module-grid">
          <div className="home-module-copy">
            <p className="eyebrow">ABOUT JENGAJAMII</p>
            <h1>Building stronger communities together.</h1>
            <p>
              JengaJamii is an independent civic technology platform helping Kenyan communities
              document infrastructure needs, connect with verified organisations, and track
              transparent local action.
            </p>
            <div className="hero-actions">
              <Link className="button button-orange" to="/infrastructure/report">Report an Issue</Link>
              <Link className="button button-outline" to="/aid">Explore Community Aid</Link>
            </div>
          </div>
          <div className="home-module-visual">
            <HeroCommunityIllustration />
          </div>
        </div>
      </section>

      <section className="pillars">
        <div className="container">
          <p className="eyebrow">CORE PRINCIPLES</p>
          <h2>Designed for public trust and local accountability</h2>
          <div className="pillar-grid">
            <article className="pillar-card">
              <span className="pillar-number">01</span>
              <PillarIcon kind="report" />
              <h3>Privacy &amp; Verification</h3>
              <p>Reports remain private until reviewed and approved by administrators, protecting reporters and communities.</p>
            </article>
            <article className="pillar-card">
              <span className="pillar-number">02</span>
              <PillarIcon kind="support" />
              <h3>No Custody of Funds</h3>
              <p>JengaJamii never holds or processes money. Contributions are coordinated directly with verified organisations.</p>
            </article>
            <article className="pillar-card">
              <span className="pillar-number">03</span>
              <PillarIcon kind="build" />
              <h3>Bilingual Guidance</h3>
              <p>Our built-in AI assistant helps citizens and organisations draft clear reports and campaigns in English or Kiswahili.</p>
            </article>
          </div>
        </div>
      </section>
    </Layout>
  )
}

function ExploreCommunitiesPage() {
  const [organisations, setOrganisations] = useState<PublicOrganisation[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getVerifiedOrganisations()
      .then((loadedOrganisations) => {
        if (active) setOrganisations(loadedOrganisations)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const normalizedSearch = search.trim().toLowerCase()
  const filteredOrganisations = organisations.filter((organisation) => (
    `${organisation.name} ${organisation.county_name ?? ''} ${organisation.description}`
      .toLowerCase()
      .includes(normalizedSearch)
  ))

  return (
    <Layout>
      <section className="module-hero community-explore-hero">
        <div className="container community-explore-grid">
          <div className="narrow">
            <p className="eyebrow">VERIFIED COMMUNITY DIRECTORY</p>
            <h1>Explore Communities</h1>
            <p>
              Discover organisations approved to represent their community on JengaJamii.
              Browse their public profiles and find campaigns that have passed administrator review.
            </p>
            <div className="hero-actions">
              <Link className="button button-orange" to="/aid">Browse approved campaigns</Link>
              <Link className="button button-outline" to="/impact">See platform activity</Link>
            </div>
          </div>
          <CommunityExploreArtwork />
        </div>
      </section>
      <section className="organisation-public-section" aria-labelledby="community-directory-title">
        <div className="container">
          <div className="organisation-panel-heading">
            <div>
              <h2 id="community-directory-title">Verified organisations</h2>
              <p>Profiles are listed only after administrator verification.</p>
            </div>
          </div>
          <label className="directory-search">
            Search by organisation, county or description
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="For example, Nairobi or community health"
            />
          </label>
          {loading && <p className="report-loading" role="status">Loading verified communities…</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {!loading && !error && organisations.length === 0 && (
            <div role="status">
              <EmptyStateIllustration
                variant="communities"
                title="No verified organisations yet"
                description="Approved organisation profiles will appear here."
              />
            </div>
          )}
          {!loading && !error && organisations.length > 0 && filteredOrganisations.length === 0 && (
            <div role="status">
              <EmptyStateIllustration
                variant="communities"
                title="No matching communities"
                description="Try a different organisation name, county or search term."
              />
            </div>
          )}
          {filteredOrganisations.length > 0 && (
            <ul className="organisation-public-list">
              {filteredOrganisations.map((organisation) => (
                <li key={organisation.id}>
                  <article className="organisation-public-card">
                    <div className="organisation-card-identity">
                      <OrganisationIdentityMark name={organisation.name} />
                      <span className="report-status-badge report-status-verified">Verified</span>
                    </div>
                    <h3>{organisation.name}</h3>
                    {organisation.county_name && (
                      <p className="organisation-public-county">{organisation.county_name}</p>
                    )}
                    <p>{organisation.description}</p>
                    {organisation.website && (
                      <a href={organisation.website} target="_blank" rel="noopener noreferrer">
                        Visit organisation website
                      </a>
                    )}
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </Layout>
  )
}

function InfrastructurePage() {
  const [categories, setCategories] = useState<InfrastructureCategory[]>([])
  const [counties, setCounties] = useState<CountyOption[]>([])
  const [filters, setFilters] = useState<InfrastructureReportFilters>({})
  const [appliedFilters, setAppliedFilters] = useState<InfrastructureReportFilters>({})
  const [reports, setReports] = useState<PublicInfrastructureReport[]>([])
  const [referenceError, setReferenceError] = useState<string | null>(null)
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [loadingReports, setLoadingReports] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([getInfrastructureCategories(), getCounties()])
      .then(([loadedCategories, loadedCounties]) => {
        if (active) {
          setCategories(loadedCategories)
          setCounties(loadedCounties)
        }
      })
      .catch((reason: unknown) => {
        if (active) setReferenceError(formatApiError(reason))
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    getPublicInfrastructureReports(appliedFilters)
      .then((loadedReports) => {
        if (active) setReports(loadedReports)
      })
      .catch((reason: unknown) => {
        if (active) {
          setReports([])
          setReportsError(formatApiError(reason))
        }
      })
      .finally(() => {
        if (active) setLoadingReports(false)
      })

    return () => {
      active = false
    }
  }, [appliedFilters])

  function updateFilter(field: 'search' | 'category' | 'status' | 'county', value: string) {
    setFilters((current) => ({ ...current, [field]: value }))
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoadingReports(true)
    setReportsError(null)
    setReports([])
    const nextFilters: InfrastructureReportFilters = {}
    if (filters.search?.trim()) nextFilters.search = filters.search.trim()
    if (filters.category) nextFilters.category = filters.category
    if (filters.status) nextFilters.status = filters.status
    if (filters.county) nextFilters.county = filters.county
    setAppliedFilters(nextFilters)
  }

  function clearFilters() {
    setLoadingReports(true)
    setReportsError(null)
    setReports([])
    setFilters({})
    setAppliedFilters({})
  }

  const hasActiveFilters = Object.values(appliedFilters).some(Boolean)

  return (
    <Layout>
      <section className="infrastructure-browse-section">
        <div className="container">
          <div className="infrastructure-browse-header module-banner-infra">
            <div>
              <p className="eyebrow eyebrow-teal">INFRASTRUCTURE WATCH · NAVY &amp; TEAL</p>
              <h1>Infrastructure Watch</h1>
              <p>Explore approved community reports, inspect ward locations on the map, and follow verified progress.</p>
              <div className="hero-actions">
                <Link className="button button-orange" to="/infrastructure/report">Submit a report</Link>
              </div>
            </div>
            <div className="module-banner-art">
              <InfrastructureWatchIllustration />
            </div>
          </div>

          {referenceError && <p className="form-error" role="alert">{referenceError}</p>}
          <form className="report-filter-form" onSubmit={applyFilters}>
            <label>
              Search reports
              <input
                type="search"
                value={filters.search ?? ''}
                onChange={(event) => updateFilter('search', event.target.value)}
                placeholder="Reference, issue or location"
              />
            </label>
            <label>
              Category
              <select
                value={filters.category ?? ''}
                onChange={(event) => updateFilter('category', event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={filters.status ?? ''}
                onChange={(event) => updateFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                {INFRASTRUCTURE_REPORT_STATUSES.map((statusOption) => (
                  <option key={statusOption.value} value={statusOption.value}>{statusOption.label}</option>
                ))}
              </select>
            </label>
            <label>
              County
              <select
                value={filters.county ?? ''}
                onChange={(event) => updateFilter('county', event.target.value)}
              >
                <option value="">All counties</option>
                {counties.map((county) => (
                  <option key={county.id} value={county.id}>{county.name}</option>
                ))}
              </select>
            </label>
            <div className="report-filter-actions">
              <button className="button button-orange" type="submit">Apply filters</button>
              <button className="button button-outline" type="button" onClick={clearFilters}>Clear</button>
            </div>
          </form>

          <div className="infrastructure-browse-grid">
            <section className="report-map-panel" aria-labelledby="report-map-title">
              <h2 id="report-map-title">Published report map</h2>
              <p>Map markers are shown only for reports explicitly published for the community.</p>
              <InfrastructureReportMap reports={reports} />
            </section>
            <section className="public-report-list" aria-labelledby="public-reports-title">
              <div className="public-report-list-heading">
                <h2 id="public-reports-title">Approved reports</h2>
                {!loadingReports && <span>{reports.length} {reports.length === 1 ? 'report' : 'reports'}</span>}
              </div>
              {loadingReports && <p className="report-loading" role="status">Loading approved reports…</p>}
              {reportsError && <p className="form-error" role="alert">{reportsError}</p>}
              {!loadingReports && !reportsError && reports.length === 0 && (
                <div role="status">
                  <EmptyStateIllustration
                    variant="reports"
                    title={hasActiveFilters ? 'No matching reports' : 'No published reports yet'}
                    description={
                      hasActiveFilters
                        ? 'Try changing or clearing your filters.'
                        : 'Submitted reports stay private until they are reviewed and approved for publication.'
                    }
                  />
                </div>
              )}
              {reports.length > 0 && (
                <ul className="public-report-cards">
                  {reports.map((report) => (
                    <li key={report.id}>
                      <article className="public-report-card">
                        <CommunityCategoryPhoto category={report.category_name} />
                        <div className="public-report-card-meta">
                          <span>{report.category_name}</span>
                          <span className={`report-status-badge report-status-${report.status}`}>
                            {getInfrastructureReportStatusLabel(report.status)}
                          </span>
                        </div>
                        <h3>
                          <Link to={`/infrastructure/reports/${report.id}`}>{report.title}</Link>
                        </h3>
                        <p>{report.description}</p>
                        <dl>
                          <div><dt>Location</dt><dd>{getInfrastructureReportLocation(report)}</dd></div>
                          <div><dt>Reference</dt><dd>{report.reference}</dd></div>
                          <div><dt>Submitted</dt><dd>{formatReportDate(report.submitted_at)}</dd></div>
                        </dl>
                        <Link className="text-link" to={`/infrastructure/reports/${report.id}`}>
                          View report details
                        </Link>
                      </article>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </section>
    </Layout>
  )
}

const INFRASTRUCTURE_REPORT_STATUSES: { value: InfrastructureReportStatus; label: string }[] = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under review' },
  { value: 'verified', label: 'Verified' },
  { value: 'referred', label: 'Referred' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
]

function getInfrastructureReportStatusLabel(status: InfrastructureReportStatus) {
  return INFRASTRUCTURE_REPORT_STATUSES.find((option) => option.value === status)?.label ?? status
}

function getInfrastructureReportLocation(report: PublicInfrastructureReport) {
  const administrativeLocation = [
    report.ward_name,
    report.subcounty_name,
    report.county_name,
  ].filter(Boolean).join(', ')
  return administrativeLocation || report.location_detail || 'Location not specified'
}

function formatReportDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(new Date(value))
}

function formatReportTimestamp(value: string) {
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function InfrastructureReportMap({ reports }: { reports: PublicInfrastructureReport[] }) {
  const mapContainer = useRef<HTMLDivElement | null>(null)
  const mapInstance = useRef<Leaflet.Map | null>(null)
  const markerLayer = useRef<Leaflet.FeatureGroup | null>(null)
  const [leaflet, setLeaflet] = useState<LeafletModule | null>(null)
  const [mapError, setMapError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    import('leaflet')
      .then((leafletModule) => {
        if (!active || !mapContainer.current) return
        const map = leafletModule.map(mapContainer.current, { scrollWheelZoom: false })
          .setView([0.0236, 37.9062], 6)
        leafletModule.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map)
        mapInstance.current = map
        markerLayer.current = leafletModule.featureGroup().addTo(map)
        setLeaflet(leafletModule)
      })
      .catch((reason: unknown) => {
        if (active) setMapError(formatApiError(reason))
      })

    return () => {
      active = false
      mapInstance.current?.remove()
      mapInstance.current = null
      markerLayer.current = null
    }
  }, [])

  useEffect(() => {
    if (!leaflet) return
    const map = mapInstance.current
    const markers = markerLayer.current
    if (!map || !markers) return

    markers.clearLayers()
    const locations: [number, number][] = []
    reports.forEach((report) => {
      if (report.latitude === null || report.longitude === null) return
      const latitude = Number(report.latitude)
      const longitude = Number(report.longitude)
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return

      const location: [number, number] = [latitude, longitude]
      locations.push(location)
      leaflet.circleMarker(location, {
        color: '#0b5664',
        fillColor: '#13a99a',
        fillOpacity: 0.9,
        radius: 8,
      }).bindTooltip(report.reference).addTo(markers)
    })

    if (locations.length === 1) {
      map.setView(locations[0], 13)
    } else if (locations.length > 1) {
      map.fitBounds(leaflet.latLngBounds(locations), { padding: [28, 28], maxZoom: 13 })
    } else {
      map.setView([0.0236, 37.9062], 6)
    }
  }, [leaflet, reports])

  return (
    <>
      <div
        className="infrastructure-report-map"
        ref={mapContainer}
        role="region"
        aria-label="Map of published infrastructure reports"
      />
      {mapError && <p className="form-error" role="alert">{mapError}</p>}
    </>
  )
}

function InfrastructureReportDetailPage() {
  const { reportId } = useParams()
  const [detailState, setDetailState] = useState<{
    reportId: string
    report: PublicInfrastructureReport | null
    error: string | null
  } | null>(null)
  const id = Number(reportId)
  const validReportId = reportId !== undefined
    && /^\d+$/.test(reportId)
    && Number.isSafeInteger(id)
    && id > 0

  useEffect(() => {
    if (!validReportId || reportId === undefined) return
    let active = true
    getPublicInfrastructureReport(id)
      .then((loadedReport) => {
        if (active) setDetailState({ reportId, report: loadedReport, error: null })
      })
      .catch((reason: unknown) => {
        if (active) {
          setDetailState({ reportId, report: null, error: formatApiError(reason) })
        }
      })

    return () => {
      active = false
    }
  }, [id, reportId, validReportId])

  const currentDetail = detailState?.reportId === reportId ? detailState : null
  const loading = validReportId && currentDetail === null
  const error = validReportId ? currentDetail?.error ?? null : 'Report not found.'
  const report = currentDetail?.report ?? null

  return (
    <Layout>
      <section className="infrastructure-detail-section">
        <div className="container">
          <Link className="text-link" to="/infrastructure">← Back to Infrastructure Watch</Link>
          {loading && <p className="report-loading" role="status">Loading report…</p>}
          {error && (
            <div className="report-empty-state" role="alert">
              <h1>Report unavailable</h1>
              <p>{error}</p>
            </div>
          )}
          {report && !loading && (
            <article className="infrastructure-detail-card">
              <CommunityCategoryPhoto category={report.category_name} />
              <p className="eyebrow">APPROVED INFRASTRUCTURE REPORT</p>
              <div className="public-report-card-meta">
                <span>{report.category_name}</span>
                <span className={`report-status-badge report-status-${report.status}`}>
                  {getInfrastructureReportStatusLabel(report.status)}
                </span>
              </div>
              <h1>{report.title}</h1>
              <p className="infrastructure-detail-description">{report.description}</p>
              <dl className="infrastructure-detail-meta">
                <div><dt>Reference</dt><dd>{report.reference}</dd></div>
                <div><dt>Location</dt><dd>{getInfrastructureReportLocation(report)}</dd></div>
                <div><dt>Submitted</dt><dd>{formatReportDate(report.submitted_at)}</dd></div>
              </dl>
              <InfrastructureReportMap reports={[report]} />
            </article>
          )}
        </div>
      </section>
    </Layout>
  )
}

interface InfrastructureReportForm {
  category: string
  county: string
  subcounty: string
  ward: string
  location_detail: string
  title: string
  description: string
  latitude: string
  longitude: string
}

function emptyInfrastructureReportForm(): InfrastructureReportForm {
  return {
    category: '',
    county: '',
    subcounty: '',
    ward: '',
    location_detail: '',
    title: '',
    description: '',
    latitude: '',
    longitude: '',
  }
}

function ReportLocationPicker({
  latitude,
  longitude,
  onPick,
  onClear,
}: {
  latitude: string
  longitude: string
  onPick: (lat: string, lng: string) => void
  onClear: () => void
}) {
  const { showToast } = useToast()
  const mapContainer = useRef<HTMLDivElement | null>(null)
  const mapInstance = useRef<Leaflet.Map | null>(null)
  const markerRef = useRef<Leaflet.CircleMarker | null>(null)
  const onPickRef = useRef(onPick)
  const [leaflet, setLeaflet] = useState<LeafletModule | null>(null)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    onPickRef.current = onPick
  }, [onPick])

  useEffect(() => {
    let active = true
    import('leaflet')
      .then((leafletModule) => {
        if (!active || !mapContainer.current) return
        const map = leafletModule.map(mapContainer.current, { scrollWheelZoom: false })
          .setView([-0.4, 36.8], 6)
        leafletModule.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map)
        map.on('click', (event: Leaflet.LeafletMouseEvent) => {
          const lat = event.latlng.lat.toFixed(6)
          const lng = event.latlng.lng.toFixed(6)
          onPickRef.current(lat, lng)
        })
        mapInstance.current = map
        setLeaflet(leafletModule)
      })
      .catch(() => {
        // Map tiles unavailable offline; manual coordinate inputs remain usable
      })

    return () => {
      active = false
      mapInstance.current?.remove()
      mapInstance.current = null
      markerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!leaflet || !mapInstance.current) return
    const map = mapInstance.current
    const lat = Number(latitude)
    const lng = Number(longitude)

    if (latitude.trim() && longitude.trim() && Number.isFinite(lat) && Number.isFinite(lng)) {
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng])
      } else {
        markerRef.current = leaflet.circleMarker([lat, lng], {
          color: '#123b68',
          fillColor: '#f5a623',
          fillOpacity: 0.95,
          radius: 9,
        }).addTo(map)
      }
      map.setView([lat, lng], Math.max(map.getZoom(), 13))
    } else if (markerRef.current) {
      markerRef.current.remove()
      markerRef.current = null
    }
  }, [leaflet, latitude, longitude])

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      showToast('Location detection is not supported by this browser.', 'error')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        onPick(position.coords.latitude.toFixed(6), position.coords.longitude.toFixed(6))
        showToast('Current location pinned on the map.')
      },
      () => {
        setLocating(false)
        showToast('Could not access your location. You can click the map instead.', 'error')
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <div className="location-picker">
      <div className="location-picker-head">
        <span>Pin location on map <span className="optional-label">(optional — click map to drop a pin)</span></span>
        <div className="location-picker-actions">
          <button
            type="button"
            className="location-picker-btn"
            disabled={locating}
            onClick={handleUseCurrentLocation}
          >
            {locating ? 'Locating…' : 'Use my current location'}
          </button>
          {(latitude || longitude) && (
            <button type="button" className="location-picker-btn" onClick={onClear}>
              Clear pin
            </button>
          )}
        </div>
      </div>
      <div
        ref={mapContainer}
        className="location-picker-map"
        role="region"
        aria-label="Interactive map to pick infrastructure issue coordinates"
      />
    </div>
  )
}

function InfrastructureReportPage() {
  const { showToast } = useToast()
  const [categories, setCategories] = useState<InfrastructureCategory[]>([])
  const [counties, setCounties] = useState<CountyOption[]>([])
  const [subcounties, setSubcounties] = useState<SubCountyOption[]>([])
  const [wards, setWards] = useState<WardOption[]>([])
  const [form, setForm] = useState(emptyInfrastructureReportForm)
  const [images, setImages] = useState<File[]>([])
  const [createdReport, setCreatedReport] = useState<CreatedInfrastructureReport | null>(null)
  const [referenceError, setReferenceError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadingReferences, setLoadingReferences] = useState(true)
  const [loadingSubcounties, setLoadingSubcounties] = useState(false)
  const [loadingWards, setLoadingWards] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    async function loadReferenceData() {
      try {
        const [loadedCategories, loadedCounties] = await Promise.all([
          getInfrastructureCategories(),
          getCounties(),
        ])
        if (active) {
          setCategories(loadedCategories)
          setCounties(loadedCounties)
        }
      } catch (reason) {
        if (active) setReferenceError(formatApiError(reason))
      } finally {
        if (active) setLoadingReferences(false)
      }
    }

    void loadReferenceData()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!form.county) return

    let active = true
    getSubCounties(Number(form.county))
      .then((items) => {
        if (active) setSubcounties(items)
      })
      .catch((reason: unknown) => {
        if (active) setReferenceError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoadingSubcounties(false)
      })

    return () => {
      active = false
    }
  }, [form.county])

  useEffect(() => {
    if (!form.subcounty) return

    let active = true
    getWards(Number(form.subcounty))
      .then((items) => {
        if (active) setWards(items)
      })
      .catch((reason: unknown) => {
        if (active) setReferenceError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoadingWards(false)
      })

    return () => {
      active = false
    }
  }, [form.subcounty])

  function updateField(field: keyof InfrastructureReportForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleCountyChange(event: ChangeEvent<HTMLSelectElement>) {
    const countyId = event.currentTarget.value
    setLoadingSubcounties(Boolean(countyId))
    setLoadingWards(false)
    setReferenceError(null)
    setForm((current) => ({
      ...current,
      county: countyId,
      subcounty: '',
      ward: '',
    }))
    setSubcounties([])
    setWards([])
  }

  function handleSubCountyChange(event: ChangeEvent<HTMLSelectElement>) {
    const subcountyId = event.currentTarget.value
    setLoadingWards(Boolean(subcountyId))
    setReferenceError(null)
    setForm((current) => ({
      ...current,
      subcounty: subcountyId,
      ward: '',
    }))
    setWards([])
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    setError(null)

    if (images.length + selected.length > MAX_REPORT_IMAGES) {
      setError(`You can attach up to ${MAX_REPORT_IMAGES} images to a report.`)
      return
    }
    if (selected.some((file) => file.size > MAX_REPORT_IMAGE_SIZE_BYTES)) {
      setError('Each image must be no larger than 5 MiB.')
      return
    }
    if (selected.some((file) => file.type && !REPORT_IMAGE_FORMATS.includes(file.type))) {
      setError('Choose JPEG, PNG, or WebP images.')
      return
    }

    setImages((current) => [...current, ...selected])
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (form.county && !form.ward) {
      setError('Choose a ward to submit the selected administrative location, or clear the location selections.')
      return
    }
    if (Boolean(form.latitude) !== Boolean(form.longitude)) {
      setError('Enter both latitude and longitude, or leave both blank.')
      return
    }
    if (!form.ward && !form.location_detail.trim() && !form.latitude) {
      setError('Provide a ward, a nearby landmark, or coordinates.')
      return
    }

    setSubmitting(true)
    const data = new FormData()
    data.set('category', form.category)
    data.set('title', form.title.trim())
    data.set('description', form.description.trim())
    if (form.ward) data.set('ward', form.ward)
    if (form.location_detail.trim()) data.set('location_detail', form.location_detail.trim())
    if (form.latitude) {
      data.set('latitude', form.latitude)
      data.set('longitude', form.longitude)
    }
    images.forEach((image) => data.append('images', image))

    try {
      setCreatedReport(await submitInfrastructureReport(data))
      showToast('Infrastructure report submitted for review.')
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  function startAnotherReport() {
    setCreatedReport(null)
    setForm(emptyInfrastructureReportForm())
    setImages([])
    setError(null)
    setLoadingSubcounties(false)
    setLoadingWards(false)
  }

  return (
    <Layout>
      <section className="report-section">
        <div className="container">
          <div className="report-card auth-card auth-card-wide">
            <p className="eyebrow">INFRASTRUCTURE WATCH</p>
            <h1>Report an issue</h1>
            <p className="auth-intro">
              Describe the infrastructure concern and where it is happening. Your report will be reviewed before it is made public.
            </p>
            {referenceError && <p className="form-error" role="alert">{referenceError}</p>}
            {createdReport ? (
              <div className="report-success" role="status">
                <h2>Report submitted</h2>
                <p>Your report has been received and is awaiting review.</p>
                <p className="report-reference">Reference: <strong>{createdReport.reference}</strong></p>
                <button className="button button-outline" type="button" onClick={startAnotherReport}>
                  Submit another report
                </button>
              </div>
            ) : (
              <>
                {!loadingReferences && categories.length === 0 && (
                  <p className="report-notice" role="status">
                    Report categories have not been configured yet. Please try again later or contact an administrator.
                  </p>
                )}
                {!loadingReferences && counties.length === 0 && (
                  <p className="report-notice" role="status">
                    Ward selections are unavailable until administrative location data is loaded. You can still add a landmark or coordinates.
                  </p>
                )}
                {error && <p className="form-error" role="alert">{error}</p>}
                <form className="report-form" onSubmit={handleSubmit}>
                  <label>
                    Report category
                    <select
                      required
                      value={form.category}
                      disabled={loadingReferences || categories.length === 0 || submitting}
                      onChange={(event) => updateField('category', event.target.value)}
                    >
                      <option value="">Select a category</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                  </label>

                  <div className="report-location-grid">
                    <label>
                      County <span className="optional-label">(optional)</span>
                      <select
                        value={form.county}
                        disabled={loadingReferences || counties.length === 0 || submitting}
                        onChange={handleCountyChange}
                      >
                        <option value="">Select a county</option>
                        {counties.map((county) => (
                          <option key={county.id} value={county.id}>{county.name}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Sub-county <span className="optional-label">(optional)</span>
                      <select
                        value={form.subcounty}
                        disabled={!form.county || loadingSubcounties || submitting}
                        onChange={handleSubCountyChange}
                      >
                        <option value="">Select a sub-county</option>
                        {subcounties.map((subcounty) => (
                          <option key={subcounty.id} value={subcounty.id}>{subcounty.name}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Ward <span className="optional-label">(optional)</span>
                      <select
                        value={form.ward}
                        disabled={!form.subcounty || loadingWards || submitting}
                        onChange={(event) => updateField('ward', event.target.value)}
                      >
                        <option value="">Select a ward</option>
                        {wards.map((ward) => (
                          <option key={ward.id} value={ward.id}>{ward.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label>
                    Nearby landmark or location details <span className="optional-label">(optional)</span>
                    <input
                      maxLength={255}
                      placeholder="Estate, village, road, bridge, junction, school, hospital or landmark"
                      value={form.location_detail}
                      onChange={(event) => updateField('location_detail', event.target.value)}
                    />
                  </label>

                  <ReportLocationPicker
                    latitude={form.latitude}
                    longitude={form.longitude}
                    onPick={(lat, lng) =>
                      setForm((current) => ({ ...current, latitude: lat, longitude: lng }))
                    }
                    onClear={() =>
                      setForm((current) => ({ ...current, latitude: '', longitude: '' }))
                    }
                  />

                  <div className="report-grid">
                    <label>
                      Latitude <span className="optional-label">(optional)</span>
                      <input
                        type="number"
                        step="any"
                        min="-90"
                        max="90"
                        value={form.latitude}
                        onChange={(event) => updateField('latitude', event.target.value)}
                      />
                    </label>
                    <label>
                      Longitude <span className="optional-label">(optional)</span>
                      <input
                        type="number"
                        step="any"
                        min="-180"
                        max="180"
                        value={form.longitude}
                        onChange={(event) => updateField('longitude', event.target.value)}
                      />
                    </label>
                  </div>

                  <label>
                    Report title
                    <input
                      required
                      maxLength={160}
                      value={form.title}
                      onChange={(event) => updateField('title', event.target.value)}
                    />
                  </label>

                  <label>
                    What is the issue?
                    <textarea
                      required
                      rows={5}
                      value={form.description}
                      onChange={(event) => updateField('description', event.target.value)}
                    />
                  </label>

                  <label>
                    Photos <span className="optional-label">(optional, up to 5; 5 MiB each)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImageSelection}
                    />
                  </label>
                  <p className="report-metadata-note">
                    Uploaded photos retain embedded metadata, including GPS/EXIF information. Avoid attaching images with details you do not want associated with this report.
                  </p>
                  {images.length > 0 && (
                    <ul className="report-image-list" aria-label="Selected photos">
                      {images.map((image, index) => (
                        <li key={`${image.name}-${image.lastModified}-${index}`}>
                          <span>{image.name} ({(image.size / 1024 / 1024).toFixed(2)} MiB)</span>
                          <button
                            type="button"
                            aria-label={`Remove ${image.name}`}
                            onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    className="button button-orange"
                    type="submit"
                    disabled={loadingReferences || categories.length === 0 || submitting}
                  >
                    {submitting ? 'Submitting report…' : 'Submit report'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </Layout>
  )
}

function ProtectedReportRoute() {
  const { user, loading } = useAuth()
  if (loading) {
    return <Layout><div className="container loading-state" role="status">Loading your account…</div></Layout>
  }
  if (!user) return <Navigate to="/login?next=%2Finfrastructure%2Freport" replace />
  return <InfrastructureReportPage />
}

function PasswordInput({
  name,
  autoComplete,
  required,
  value,
  onChange,
}: {
  name: string
  autoComplete: string
  required?: boolean
  value: string
  onChange: (value: string) => void
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="password-field-wrap">
      <input
        type={visible ? 'text' : 'password'}
        name={name}
        autoComplete={autoComplete}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        className="password-toggle"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-3.17 4.49" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  )
}

function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedNext = searchParams.get('next')
  const returnPath = requestedNext === '/infrastructure/report' || requestedNext === '/assistant'
    ? requestedNext
    : '/dashboard'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={returnPath} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate(returnPath)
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
              <PasswordInput
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={setPassword}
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
                    <PasswordInput
                      name="password"
                      autoComplete="new-password"
                      required
                      value={form.password}
                      onChange={(value) => updateField('password', value)}
                    />
                  </label>
                  <label>
                    Confirm password
                    <PasswordInput
                      name="password_confirm"
                      autoComplete="new-password"
                      required
                      value={form.password_confirm}
                      onChange={(value) => updateField('password_confirm', value)}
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
                  <PasswordInput
                    name="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={setPassword}
                  />
                </label>
                <label>
                  Confirm new password
                  <PasswordInput
                    name="password_confirm"
                    autoComplete="new-password"
                    required
                    value={passwordConfirm}
                    onChange={setPasswordConfirm}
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

function NotificationInbox() {
  const { showToast } = useToast()
  const [notifications, setNotifications] = useState<UserNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    getMyNotifications()
      .then((loadedNotifications) => {
        if (active) setNotifications(loadedNotifications)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function markRead(notificationId: number) {
    setError(null)
    setUpdatingId(notificationId)
    try {
      const updatedNotification = await markNotificationRead(notificationId)
      setNotifications((current) => current.map((notification) => (
        notification.id === updatedNotification.id ? updatedNotification : notification
      )))
      showToast('Notification marked as read.', 'info')
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setUpdatingId(null)
    }
  }

  const unreadCount = notifications.filter((notification) => notification.read_at === null).length

  return (
    <section className="activity-panel" aria-labelledby="notification-inbox-title">
      <div className="activity-panel-heading">
        <div>
          <h2 id="notification-inbox-title">Notifications</h2>
          <p>Private updates about your JengaJamii activity.</p>
        </div>
        {!loading && !error && <span>{unreadCount} unread</span>}
      </div>
      {loading && <p className="report-loading" role="status">Loading notifications…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && notifications.length === 0 && (
        <div className="report-empty-state" role="status">
          <h3>You’re all caught up</h3>
          <p>Updates about reports, applications, campaigns and contributions will appear here.</p>
        </div>
      )}
      {notifications.length > 0 && (
        <ul className="activity-list">
          {notifications.map((notification) => (
            <li key={notification.id}>
              <article className={`activity-card${notification.read_at ? ' activity-card-read' : ''}`}>
                <div className="activity-card-heading">
                  <h3>{notification.title}</h3>
                  <time dateTime={notification.created_at}>
                    {formatReportTimestamp(notification.created_at)}
                  </time>
                </div>
                <p>{notification.message}</p>
                {notification.read_at === null && (
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={updatingId !== null}
                    onClick={() => void markRead(notification.id)}
                  >
                    {updatingId === notification.id ? 'Saving…' : 'Mark as read'}
                  </button>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function AuditEventPanel() {
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAuditEvents()
      .then((loadedEvents) => {
        if (active) setEvents(loadedEvents)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <section className="activity-panel" aria-labelledby="audit-events-title">
      <div className="activity-panel-heading">
        <div>
          <h2 id="audit-events-title">Recent moderation activity</h2>
          <p>Latest 100 status, review and publication actions.</p>
        </div>
      </div>
      {loading && <p className="report-loading" role="status">Loading audit events…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && events.length === 0 && (
        <div className="report-empty-state" role="status">
          <h3>No moderation activity yet</h3>
          <p>Administrator and verifier actions will be recorded here.</p>
        </div>
      )}
      {events.length > 0 && (
        <ul className="activity-list">
          {events.map((event) => (
            <li key={event.id}>
              <article className="activity-card activity-card-read">
                <div className="activity-card-heading">
                  <h3>{event.summary}</h3>
                  <time dateTime={event.created_at}>
                    {formatReportTimestamp(event.created_at)}
                  </time>
                </div>
                <p>{event.action.replaceAll('.', ' ')} · {event.entity_type.replaceAll('_', ' ')} #{event.entity_id}</p>
                <p className="optional-label">
                  By {event.actor_email || 'Account unavailable'}
                  {event.details.from !== undefined && event.details.to !== undefined
                    ? ` · ${event.details.from} → ${event.details.to}`
                    : ''}
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function AccountDashboard() {
  const { user, logout, updateProfile } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [reports, setReports] = useState<CitizenInfrastructureReport[]>([])
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [loadingReports, setLoadingReports] = useState(true)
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
  const [activeTab, setActiveTab] = useState<'overview' | 'notifications' | 'reports' | 'community' | 'moderation' | 'admin'>('overview')

  useEffect(() => {
    let active = true
    getCitizenInfrastructureReports()
      .then((loadedReports) => {
        if (active) setReports(loadedReports)
      })
      .catch((reason: unknown) => {
        if (active) setReportsError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoadingReports(false)
      })

    return () => {
      active = false
    }
  }, [])

  if (!user) return <Navigate to="/login" replace />

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileError(null)
    setProfileSaved(false)
    setSavingProfile(true)
    try {
      await updateProfile(profile)
      setProfileSaved(true)
      showToast('Profile updated.')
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

  const isStaffModerator = user.role === 'administrator' || user.role === 'field_verifier'
  const isAdmin = user.role === 'administrator'
  const hasCommunityTab = user.role === 'citizen' || user.role === 'organisation'

  const reportStatusCounts = reports.reduce(
    (acc, report) => {
      acc[report.status] = (acc[report.status] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  return (
    <Layout>
      <section className="account-section">
        <div className="container account-panel">
          <div className="dashboard-topbar">
            <div>
              <p className="eyebrow eyebrow-teal">YOUR JENGAJAMII ACCOUNT</p>
              <div className="dashboard-title-row">
                <h1>Welcome, {user.first_name}</h1>
                <span className="dashboard-role-badge">{user.role.replace('_', ' ')}</span>
              </div>
              <p className="account-lead">
                Manage your profile, notifications, community contributions, and infrastructure reports.
              </p>
            </div>
            <div className="dashboard-quick-actions">
              <Link className="button button-orange" to="/infrastructure/report">Report an Issue</Link>
              <button
                className="button button-outline"
                type="button"
                onClick={() => void handleSignOut()}
                disabled={submitting}
              >
                {submitting ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          </div>

          <nav className="dashboard-tabs" aria-label="Account sections">
            <button
              type="button"
              className={`dashboard-tab ${activeTab === 'overview' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              Overview &amp; Profile
            </button>
            <button
              type="button"
              className={`dashboard-tab ${activeTab === 'notifications' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('notifications')}
            >
              Notifications
            </button>
            <button
              type="button"
              className={`dashboard-tab ${activeTab === 'reports' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('reports')}
            >
              My Reports ({reports.length})
            </button>
            {hasCommunityTab && (
              <button
                type="button"
                className={`dashboard-tab ${activeTab === 'community' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('community')}
              >
                {user.role === 'organisation' ? 'Campaigns & Offers' : 'Aid & Organisation'}
              </button>
            )}
            {isStaffModerator && (
              <button
                type="button"
                className={`dashboard-tab ${activeTab === 'moderation' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('moderation')}
              >
                Report Moderation
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                className={`dashboard-tab ${activeTab === 'admin' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('admin')}
              >
                Admin &amp; Audit
              </button>
            )}
          </nav>

          {error && <p className="form-error" role="alert">{error}</p>}

          {activeTab === 'overview' && (
            <div className="dashboard-tab-panel">
              <div className="dashboard-summary-grid">
                <article className="dashboard-summary-card">
                  <span>Account role</span>
                  <strong>{user.role.replace('_', ' ')}</strong>
                </article>
                <article className="dashboard-summary-card">
                  <span>My submitted reports</span>
                  <strong>{loadingReports ? '…' : reports.length}</strong>
                </article>
                <article className="dashboard-summary-card">
                  <span>Verified / Resolved</span>
                  <strong>
                    {loadingReports
                      ? '…'
                      : (reportStatusCounts.verified ?? 0) + (reportStatusCounts.resolved ?? 0)}
                  </strong>
                </article>
              </div>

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
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="dashboard-tab-panel">
              <NotificationInbox />
            </div>
          )}

          {activeTab === 'community' && hasCommunityTab && (
            <div className="dashboard-tab-panel">
              {(user.role === 'citizen' || user.role === 'organisation') && (
                <OrganisationApplicationPanel />
              )}
              {user.role === 'organisation' && <CampaignManagementPanel />}
              {user.role === 'citizen' && <CitizenContributionPanel />}
              {user.role === 'organisation' && <OrganisationContributionPanel />}
            </div>
          )}

          {activeTab === 'admin' && isAdmin && (
            <div className="dashboard-tab-panel">
              <OrganisationReviewPanel />
              <CampaignReviewPanel />
              <AuditEventPanel />
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="dashboard-tab-panel">
              <section className="citizen-reports" aria-labelledby="citizen-reports-title">
                <div className="citizen-reports-heading">
                  <h2 id="citizen-reports-title">My infrastructure reports</h2>
                  {!loadingReports && !reportsError && (
                    <span>{reports.length} {reports.length === 1 ? 'report' : 'reports'}</span>
                  )}
                </div>
                {loadingReports && <p className="report-loading" role="status">Loading your reports…</p>}
                {reportsError && <p className="form-error" role="alert">{reportsError}</p>}
                {!loadingReports && !reportsError && reports.length === 0 && (
                  <EmptyStateIllustration
                    variant="reports"
                    title="No reports yet"
                    description="Reports you submit will appear here with their private review and status history."
                    action={<Link className="button button-orange" to="/infrastructure/report">Submit a report</Link>}
                  />
                )}
                {reports.length > 0 && (
                  <ul className="citizen-report-list">
                    {reports.map((report) => (
                      <li key={report.id}>
                        <article className="citizen-report-card">
                          <div className="citizen-report-card-heading">
                            <div>
                              <p className="eyebrow">{report.reference} · {report.category_name}</p>
                              <h3>{report.title}</h3>
                            </div>
                            <span className={`report-status-badge report-status-${report.status}`}>
                              {getInfrastructureReportStatusLabel(report.status)}
                            </span>
                          </div>
                          <p className="citizen-report-description">{report.description}</p>
                          <dl className="citizen-report-meta">
                            <div><dt>Location</dt><dd>{getInfrastructureReportLocation(report)}</dd></div>
                            <div><dt>Submitted</dt><dd>{formatReportDate(report.submitted_at)}</dd></div>
                          </dl>
                          <section className="citizen-report-history" aria-label={`Status history for ${report.reference}`}>
                            <h4>Status history</h4>
                            <ol>
                              {report.status_history.map((entry, index) => (
                                <li key={`${entry.changed_at}-${entry.new_status}-${index}`}>
                                  <div>
                                    <strong>{getInfrastructureReportStatusLabel(entry.new_status)}</strong>
                                    {entry.previous_status && (
                                      <span> from {getInfrastructureReportStatusLabel(entry.previous_status)}</span>
                                    )}
                                  </div>
                                  <p>{entry.note || 'Status updated.'}</p>
                                  <time dateTime={entry.changed_at}>{formatReportTimestamp(entry.changed_at)}</time>
                                </li>
                              ))}
                            </ol>
                          </section>
                        </article>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {activeTab === 'moderation' && isStaffModerator && (
            <div className="dashboard-tab-panel">
              <InfrastructureModerationPanel canPublish={user.role === 'administrator'} />
            </div>
          )}
        </div>
      </section>
    </Layout>
  )
}

function emptyOrganisationApplication(): OrganisationApplicationInput {
  return {
    name: '',
    registration_number: '',
    description: '',
    contact_email: '',
    contact_phone: '',
    website: '',
    county: null,
  }
}

function OrganisationApplicationPanel() {
  const { user } = useAuth()
  const [application, setApplication] = useState<OrganisationApplication | null>(null)
  const [counties, setCounties] = useState<CountyOption[]>([])
  const [form, setForm] = useState<OrganisationApplicationInput>(emptyOrganisationApplication)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([getOrganisationApplication(), getCounties()])
      .then(([result, availableCounties]) => {
        if (!active) return
        setApplication(result.application)
        setCounties(availableCounties)
        if (result.application) {
          setForm({
            name: result.application.name,
            registration_number: result.application.registration_number,
            description: result.application.description,
            contact_email: result.application.contact_email,
            contact_phone: result.application.contact_phone,
            website: result.application.website,
            county: result.application.county,
          })
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  if (!user || (user.role !== 'citizen' && user.role !== 'organisation')) return null

  function updateField<K extends keyof OrganisationApplicationInput>(
    field: K,
    value: OrganisationApplicationInput[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSaved(false)
    setSubmitting(true)
    try {
      const updatedApplication = application
        ? await updateOrganisationApplication(form)
        : await createOrganisationApplication(form)
      setApplication(updatedApplication)
      setForm({
        name: updatedApplication.name,
        registration_number: updatedApplication.registration_number,
        description: updatedApplication.description,
        contact_email: updatedApplication.contact_email,
        contact_phone: updatedApplication.contact_phone,
        website: updatedApplication.website,
        county: updatedApplication.county,
      })
      setSaved(true)
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  const profileIsReadOnly = application?.status === 'verified' || user.role === 'organisation'

  return (
    <section className="organisation-panel" aria-labelledby="organisation-panel-title">
      <div className="organisation-panel-heading">
        <div>
          <h2 id="organisation-panel-title">
            {profileIsReadOnly ? 'Verified organisation profile' : 'Organisation verification'}
          </h2>
          <p>
            {profileIsReadOnly
              ? 'Your verified profile is publicly listed on the Community Aid page.'
              : 'Apply using your citizen account. An administrator reviews each application before your profile is published.'}
          </p>
        </div>
        {application && (
          <span className={`report-status-badge report-status-${application.status}`}>
            {application.status === 'pending'
              ? 'Pending review'
              : application.status === 'verified'
                ? 'Verified'
                : 'Changes requested'}
          </span>
        )}
      </div>
      {loading && <p className="report-loading" role="status">Loading your application…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="profile-saved" role="status">Organisation application saved.</p>}
      {application?.status === 'rejected' && application.review_note && (
        <p className="organisation-review-note">
          <strong>Administrator feedback:</strong> {application.review_note}
        </p>
      )}
      {profileIsReadOnly && application && (
        <dl className="account-details organisation-details">
          <div><dt>Organisation</dt><dd>{application.name}</dd></div>
          <div><dt>Description</dt><dd>{application.description}</dd></div>
          {application.registration_number && (
            <div><dt>Registration</dt><dd>{application.registration_number}</dd></div>
          )}
          <div><dt>Contact email</dt><dd>{application.contact_email}</dd></div>
          <div><dt>Contact phone</dt><dd>{application.contact_phone}</dd></div>
          {application.website && (
            <div><dt>Website</dt><dd><a href={application.website} target="_blank" rel="noopener noreferrer">{application.website}</a></dd></div>
          )}
          {application.county_name && <div><dt>County</dt><dd>{application.county_name}</dd></div>}
        </dl>
      )}
      {profileIsReadOnly && !application && !loading && (
        <p className="form-error" role="alert">
          No verified organisation profile is linked to this account. Contact an administrator for help.
        </p>
      )}
      {!profileIsReadOnly && !loading && !error && (
        <form className="organisation-form" onSubmit={handleSubmit}>
          <label>
            Organisation name
            <input
              maxLength={180}
              required
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
            />
          </label>
          <div className="form-row">
            <label>
              Registration number <span className="optional-label">(optional)</span>
              <input
                maxLength={100}
                value={form.registration_number}
                onChange={(event) => updateField('registration_number', event.target.value)}
              />
            </label>
            <label>
              County <span className="optional-label">(optional)</span>
              <select
                value={form.county?.toString() ?? ''}
                onChange={(event) => updateField('county', event.target.value ? Number(event.target.value) : null)}
              >
                <option value="">Select a county</option>
                {counties.map((county) => (
                  <option key={county.id} value={county.id}>{county.name}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Organisation description
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
            />
          </label>
          <div className="form-row">
            <label>
              Contact email
              <input
                type="email"
                autoComplete="email"
                required
                value={form.contact_email}
                onChange={(event) => updateField('contact_email', event.target.value)}
              />
            </label>
            <label>
              Contact phone
              <input
                type="tel"
                autoComplete="tel"
                required
                value={form.contact_phone}
                onChange={(event) => updateField('contact_phone', event.target.value)}
              />
            </label>
          </div>
          <label>
            Website <span className="optional-label">(optional)</span>
            <input
              type="url"
              value={form.website}
              onChange={(event) => updateField('website', event.target.value)}
            />
          </label>
          <button className="button button-orange" type="submit" disabled={submitting}>
            {submitting
              ? 'Saving application…'
              : application?.status === 'rejected'
                ? 'Resubmit application'
                : application
                  ? 'Save application'
                  : 'Submit for verification'}
          </button>
        </form>
      )}
    </section>
  )
}

function OrganisationReviewPanel() {
  const [applications, setApplications] = useState<OrganisationReviewApplication[]>([])
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getOrganisationReviewQueue()
      .then((loadedApplications) => {
        if (active) setApplications(loadedApplications)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function decide(applicationId: number, decision: 'verified' | 'rejected') {
    const reviewNote = reviewNotes[applicationId]?.trim() ?? ''
    if (decision === 'rejected' && !reviewNote) {
      setError('Add a reason before rejecting an application.')
      return
    }
    setError(null)
    setUpdatingId(applicationId)
    try {
      await reviewOrganisationApplication(applicationId, decision, reviewNote)
      setApplications((current) => current.filter((application) => application.id !== applicationId))
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <section className="organisation-review-panel" aria-labelledby="organisation-review-title">
      <div className="organisation-panel-heading">
        <div>
          <h2 id="organisation-review-title">Organisation applications</h2>
          <p>Verify eligible organisations or return applications with a clear reason.</p>
        </div>
        {!loading && !error && <span>{applications.length} pending</span>}
      </div>
      {loading && <p className="report-loading" role="status">Loading applications…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && applications.length === 0 && (
        <div className="report-empty-state" role="status">
          <h3>No organisation applications to review</h3>
          <p>New citizen applications will appear here.</p>
        </div>
      )}
      {applications.length > 0 && (
        <ul className="organisation-review-list">
          {applications.map((application) => (
            <li key={application.id}>
              <article className="organisation-review-card">
                <div className="organisation-panel-heading">
                  <div>
                    <p className="eyebrow">{application.applicant_email}</p>
                    <h3>{application.name}</h3>
                  </div>
                  {application.county_name && <span>{application.county_name}</span>}
                </div>
                <p className="citizen-report-description">{application.description}</p>
                <dl className="citizen-report-meta">
                  {application.registration_number && (
                    <div><dt>Registration</dt><dd>{application.registration_number}</dd></div>
                  )}
                  <div><dt>Contact</dt><dd>{application.contact_email} · {application.contact_phone}</dd></div>
                  {application.website && <div><dt>Website</dt><dd>{application.website}</dd></div>}
                </dl>
                <div className="organisation-review-actions">
                  <label>
                    Review note <span className="optional-label">(required to reject)</span>
                    <textarea
                      rows={3}
                      value={reviewNotes[application.id] ?? ''}
                      onChange={(event) => setReviewNotes((current) => ({
                        ...current,
                        [application.id]: event.target.value,
                      }))}
                    />
                  </label>
                  <div className="moderation-action-buttons">
                    <button
                      className="button button-orange"
                      type="button"
                      disabled={updatingId !== null}
                      onClick={() => void decide(application.id, 'verified')}
                    >
                      {updatingId === application.id ? 'Saving…' : 'Verify organisation'}
                    </button>
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={updatingId !== null}
                      onClick={() => void decide(application.id, 'rejected')}
                    >
                      {updatingId === application.id ? 'Saving…' : 'Request changes'}
                    </button>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

interface CampaignEditorValues {
  title: string
  summary: string
  description: string
  category: string
  county: string
  target_amount: string
  non_cash_needs: string
}

function emptyCampaignEditorValues(): CampaignEditorValues {
  return {
    title: '',
    summary: '',
    description: '',
    category: '',
    county: '',
    target_amount: '',
    non_cash_needs: '',
  }
}

function toCampaignInput(values: CampaignEditorValues): CampaignInput {
  return {
    title: values.title.trim(),
    summary: values.summary.trim(),
    description: values.description.trim(),
    category: Number(values.category),
    county: values.county ? Number(values.county) : null,
    target_amount: values.target_amount.trim() || null,
    non_cash_needs: values.non_cash_needs.trim(),
  }
}

function getCampaignStatusLabel(statusValue: Campaign['status']) {
  switch (statusValue) {
    case 'draft':
      return 'Draft'
    case 'pending':
      return 'Pending review'
    case 'approved':
      return 'Approved'
    case 'rejected':
      return 'Changes requested'
  }
}

function formatCampaignAmount(amount: string | null) {
  if (!amount) return null
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(Number(amount))
}

function CampaignManagementPanel() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [categories, setCategories] = useState<CampaignCategory[]>([])
  const [counties, setCounties] = useState<CountyOption[]>([])
  const [form, setForm] = useState<CampaignEditorValues>(emptyCampaignEditorValues)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([getMyCampaigns(), getCampaignCategories(), getCounties()])
      .then(([loadedCampaigns, availableCategories, availableCounties]) => {
        if (!active) return
        setCampaigns(loadedCampaigns)
        setCategories(availableCategories)
        setCounties(availableCounties)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function updateField<K extends keyof CampaignEditorValues>(
    field: K,
    value: CampaignEditorValues[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function openNewCampaign() {
    setEditingId(null)
    setForm(emptyCampaignEditorValues())
    setEditorOpen(true)
    setError(null)
    setNotice(null)
  }

  function openCampaignEditor(campaign: Campaign) {
    setEditingId(campaign.id)
    setForm({
      title: campaign.title,
      summary: campaign.summary,
      description: campaign.description,
      category: campaign.category.toString(),
      county: campaign.county?.toString() ?? '',
      target_amount: campaign.target_amount ?? '',
      non_cash_needs: campaign.non_cash_needs,
    })
    setEditorOpen(true)
    setError(null)
    setNotice(null)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!form.target_amount.trim() && !form.non_cash_needs.trim()) {
      setError('Add an informational monetary target or describe the non-cash needs.')
      return
    }

    setSaving(true)
    try {
      const input = toCampaignInput(form)
      const savedCampaign = editingId === null
        ? await createCampaign(input)
        : await updateCampaign(editingId, input)
      setCampaigns((current) => editingId === null
        ? [savedCampaign, ...current]
        : current.map((campaign) => campaign.id === savedCampaign.id ? savedCampaign : campaign))
      setNotice(
        savedCampaign.status === 'draft'
          ? 'Campaign saved as a draft. Submit it when it is ready for review.'
          : 'Campaign updated.',
      )
      setEditorOpen(false)
      setEditingId(null)
      setForm(emptyCampaignEditorValues())
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmitForReview(campaignId: number) {
    setError(null)
    setNotice(null)
    setUpdatingId(campaignId)
    try {
      const submittedCampaign = await submitCampaign(campaignId)
      setCampaigns((current) => current.map((campaign) => (
        campaign.id === submittedCampaign.id ? submittedCampaign : campaign
      )))
      setNotice('Campaign submitted for administrator review.')
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <section className="campaign-panel" aria-labelledby="campaign-management-title">
      <div className="campaign-panel-heading">
        <div>
          <h2 id="campaign-management-title">Manage community campaigns</h2>
          <p>
            Create a draft, then submit it for administrator approval. Edits to approved
            campaigns hide them until the updated version is approved.
          </p>
        </div>
        <button
          className="button button-outline"
          type="button"
          disabled={loading || categories.length === 0}
          onClick={openNewCampaign}
        >
          Create campaign
        </button>
      </div>
      {loading && <p className="report-loading" role="status">Loading your campaigns…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="profile-saved" role="status">{notice}</p>}
      {!loading && categories.length === 0 && !error && (
        <p className="campaign-policy-note">
          Campaign categories are not configured yet. Ask an administrator to add categories before creating a campaign.
        </p>
      )}
      {editorOpen && (
        <form className="campaign-form" onSubmit={handleSave}>
          <h3>{editingId === null ? 'New campaign' : 'Edit campaign'}</h3>
          {editingId !== null && campaigns.find((campaign) => campaign.id === editingId)?.status === 'approved' && (
            <p className="campaign-policy-note">
              Saving these edits will unpublish the current campaign until an administrator approves it again.
            </p>
          )}
          <label>
            Campaign title
            <input
              maxLength={180}
              required
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
            />
          </label>
          <label>
            Short summary
            <input
              maxLength={280}
              required
              value={form.summary}
              onChange={(event) => updateField('summary', event.target.value)}
            />
          </label>
          <div className="form-row">
            <label>
              Category
              <select
                required
                value={form.category}
                onChange={(event) => updateField('category', event.target.value)}
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label>
              County <span className="optional-label">(optional)</span>
              <select
                value={form.county}
                onChange={(event) => updateField('county', event.target.value)}
              >
                <option value="">Select a county</option>
                {counties.map((county) => (
                  <option key={county.id} value={county.id}>{county.name}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Campaign description
            <textarea
              required
              rows={5}
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
            />
          </label>
          <label>
            Indicative monetary target in KES <span className="optional-label">(optional; no payments are processed here)</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.target_amount}
              onChange={(event) => updateField('target_amount', event.target.value)}
            />
          </label>
          <label>
            Non-cash needs <span className="optional-label">(optional)</span>
            <textarea
              rows={3}
              value={form.non_cash_needs}
              onChange={(event) => updateField('non_cash_needs', event.target.value)}
            />
          </label>
          <p className="campaign-policy-note">
            Describe at least one type of support. JengaJamii does not collect or hold campaign funds.
          </p>
          <div className="moderation-action-buttons">
            <button className="button button-orange" type="submit" disabled={saving}>
              {saving ? 'Saving campaign…' : 'Save draft'}
            </button>
            <button
              className="button button-outline"
              type="button"
              disabled={saving}
              onClick={() => {
                setEditorOpen(false)
                setEditingId(null)
                setError(null)
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {!loading && !error && campaigns.length === 0 && (
        <div className="report-empty-state" role="status">
          <h3>No campaigns yet</h3>
          <p>Your campaigns will appear here with their review status.</p>
        </div>
      )}
      {campaigns.length > 0 && (
        <ul className="campaign-management-list">
          {campaigns.map((campaign) => (
            <li key={campaign.id}>
              <article className="campaign-management-card">
                <div className="campaign-card-heading">
                  <div>
                    <p className="eyebrow">{campaign.category_name}{campaign.county_name ? ` · ${campaign.county_name}` : ''}</p>
                    <h3>{campaign.title}</h3>
                  </div>
                  <span className={`campaign-status-badge campaign-status-${campaign.status}`}>
                    {getCampaignStatusLabel(campaign.status)}
                  </span>
                </div>
                <p>{campaign.summary}</p>
                {campaign.review_note && (
                  <p className="organisation-review-note">
                    <strong>Administrator feedback:</strong> {campaign.review_note}
                  </p>
                )}
                <div className="moderation-action-buttons">
                  {campaign.status !== 'pending' && (
                    <button
                      className="button button-outline"
                      type="button"
                      onClick={() => openCampaignEditor(campaign)}
                    >
                      Edit
                    </button>
                  )}
                  {campaign.status === 'draft' && (
                    <button
                      className="button button-orange"
                      type="button"
                      disabled={updatingId !== null}
                      onClick={() => void handleSubmitForReview(campaign.id)}
                    >
                      {updatingId === campaign.id ? 'Submitting…' : 'Submit for review'}
                    </button>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CampaignReviewPanel() {
  const [campaigns, setCampaigns] = useState<CampaignReviewItem[]>([])
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getCampaignReviewQueue()
      .then((loadedCampaigns) => {
        if (active) setCampaigns(loadedCampaigns)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function decide(campaignId: number, decision: 'approved' | 'rejected') {
    const reviewNote = reviewNotes[campaignId]?.trim() ?? ''
    if (decision === 'rejected' && !reviewNote) {
      setError('Add a reason before requesting changes to a campaign.')
      return
    }
    setError(null)
    setUpdatingId(campaignId)
    try {
      await reviewCampaign(campaignId, decision, reviewNote)
      setCampaigns((current) => current.filter((campaign) => campaign.id !== campaignId))
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <section className="campaign-review-panel" aria-labelledby="campaign-review-title">
      <div className="campaign-panel-heading">
        <div>
          <h2 id="campaign-review-title">Campaign approvals</h2>
          <p>Review submitted campaigns. Only approved campaigns are publicly visible.</p>
        </div>
        {!loading && !error && <span>{campaigns.length} pending</span>}
      </div>
      {loading && <p className="report-loading" role="status">Loading campaigns for review…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && campaigns.length === 0 && (
        <div className="report-empty-state" role="status">
          <h3>No campaigns to review</h3>
          <p>Campaigns submitted by verified organisations will appear here.</p>
        </div>
      )}
      {campaigns.length > 0 && (
        <ul className="campaign-management-list">
          {campaigns.map((campaign) => (
            <li key={campaign.id}>
              <article className="campaign-management-card">
                <div className="campaign-card-heading">
                  <div>
                    <p className="eyebrow">{campaign.organisation_email} · {campaign.category_name}</p>
                    <h3>{campaign.title}</h3>
                  </div>
                  {campaign.county_name && <span>{campaign.county_name}</span>}
                </div>
                <p>{campaign.summary}</p>
                <p className="citizen-report-description">{campaign.description}</p>
                {campaign.target_amount && (
                  <p><strong>Indicative target:</strong> {formatCampaignAmount(campaign.target_amount)}</p>
                )}
                {campaign.non_cash_needs && (
                  <p><strong>Non-cash needs:</strong> {campaign.non_cash_needs}</p>
                )}
                <div className="campaign-review-actions">
                  <label>
                    Review note <span className="optional-label">(required to request changes)</span>
                    <textarea
                      rows={3}
                      value={reviewNotes[campaign.id] ?? ''}
                      onChange={(event) => setReviewNotes((current) => ({
                        ...current,
                        [campaign.id]: event.target.value,
                      }))}
                    />
                  </label>
                  <div className="moderation-action-buttons">
                    <button
                      className="button button-orange"
                      type="button"
                      disabled={updatingId !== null}
                      onClick={() => void decide(campaign.id, 'approved')}
                    >
                      {updatingId === campaign.id ? 'Saving…' : 'Approve campaign'}
                    </button>
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={updatingId !== null}
                      onClick={() => void decide(campaign.id, 'rejected')}
                    >
                      {updatingId === campaign.id ? 'Saving…' : 'Request changes'}
                    </button>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function getContributionTypeLabel(type: ContributionType) {
  const labels: Record<ContributionType, string> = {
    monetary: 'Monetary pledge',
    goods: 'Goods',
    services: 'Services',
    volunteer: 'Volunteer time',
  }
  return labels[type]
}

function getContributionStatusLabel(status: ContributionStatus) {
  const labels: Record<ContributionStatus, string> = {
    pending: 'Awaiting organisation',
    accepted: 'Accepted',
    fulfilled: 'Fulfilled',
    declined: 'Declined',
    withdrawn: 'Withdrawn',
  }
  return labels[status]
}

function CitizenContributionPanel() {
  const [contributions, setContributions] = useState<CitizenContribution[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getMyContributions()
      .then((loadedContributions) => {
        if (active) setContributions(loadedContributions)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleWithdraw(contributionId: number) {
    setError(null)
    setNotice(null)
    setUpdatingId(contributionId)
    try {
      const updatedContribution = await withdrawContribution(contributionId)
      setContributions((current) => current.map((contribution) => (
        contribution.id === updatedContribution.id ? updatedContribution : contribution
      )))
      setNotice('Your contribution offer was withdrawn.')
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <section className="contribution-panel" aria-labelledby="citizen-contributions-title">
      <div className="campaign-panel-heading">
        <div>
          <h2 id="citizen-contributions-title">My contribution offers</h2>
          <p>Review your private history and withdraw offers that are still awaiting a response.</p>
        </div>
      </div>
      {loading && <p className="report-loading" role="status">Loading your contributions…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="profile-saved" role="status">{notice}</p>}
      {!loading && !error && contributions.length === 0 && (
        <div className="report-empty-state" role="status">
          <h3>No contribution offers yet</h3>
          <p>Offer money, goods, services or volunteer time through an approved campaign.</p>
          <Link className="button button-orange" to="/aid">Browse approved campaigns</Link>
        </div>
      )}
      {contributions.length > 0 && (
        <ul className="contribution-list">
          {contributions.map((contribution) => (
            <li key={contribution.id}>
              <article className="contribution-card">
                <div className="campaign-card-heading">
                  <div>
                    <p className="eyebrow">{getContributionTypeLabel(contribution.contribution_type)}</p>
                    <h3>
                      {contribution.campaign_is_public
                        ? (
                          <Link to={`/aid/campaigns/${contribution.campaign_id}`}>
                            {contribution.campaign_title}
                          </Link>
                        )
                        : contribution.campaign_title}
                    </h3>
                  </div>
                  <span className={`contribution-status-badge contribution-status-${contribution.status}`}>
                    {getContributionStatusLabel(contribution.status)}
                  </span>
                </div>
                <p className="contribution-organisation">{contribution.organisation_name}</p>
                {contribution.contribution_type === 'monetary' && contribution.amount && (
                  <p><strong>Intended amount:</strong> {formatCampaignAmount(contribution.amount)}</p>
                )}
                {contribution.description && <p>{contribution.description}</p>}
                <p className="optional-label">Offered {formatReportDate(contribution.created_at)}</p>
                {contribution.status === 'pending' && (
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={updatingId !== null}
                    onClick={() => void handleWithdraw(contribution.id)}
                  >
                    {updatingId === contribution.id ? 'Withdrawing…' : 'Withdraw offer'}
                  </button>
                )}
                {(contribution.status === 'accepted' || contribution.status === 'fulfilled') && (
                  <p className="campaign-policy-note">
                    {contribution.status === 'accepted'
                      ? 'The organisation accepted this offer. Coordinate fulfilment directly with them; accepted offers can no longer be withdrawn here.'
                      : 'The organisation marked this offer fulfilled.'}
                    {contribution.organisation_email && (
                      <> Contact: <a href={`mailto:${contribution.organisation_email}`}>{contribution.organisation_email}</a>.</>
                    )}
                  </p>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function OrganisationContributionPanel() {
  const [contributions, setContributions] = useState<OrganisationContribution[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getOrganisationContributions()
      .then((loadedContributions) => {
        if (active) setContributions(loadedContributions)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleStatusUpdate(
    contributionId: number,
    status: 'accepted' | 'declined' | 'fulfilled',
  ) {
    setError(null)
    setNotice(null)
    setUpdatingId(contributionId)
    try {
      const updatedContribution = await updateOrganisationContributionStatus(contributionId, status)
      setContributions((current) => current.map((contribution) => (
        contribution.id === updatedContribution.id ? updatedContribution : contribution
      )))
      setNotice(`Contribution marked ${getContributionStatusLabel(updatedContribution.status).toLowerCase()}.`)
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <section className="contribution-panel" aria-labelledby="organisation-contributions-title">
      <div className="campaign-panel-heading">
        <div>
          <h2 id="organisation-contributions-title">Manage contribution offers</h2>
          <p>
            Accept or decline new offers, then mark accepted support fulfilled when it has been received.
            Contributor contact details are private to your organisation.
          </p>
        </div>
        {!loading && !error && (
          <span>{contributions.filter((contribution) => contribution.status === 'pending').length} pending</span>
        )}
      </div>
      <p className="campaign-policy-note">
        Monetary offers are pledges only. Arrange any transfer directly with the contributor;
        JengaJamii never receives or holds funds.
      </p>
      {loading && <p className="report-loading" role="status">Loading contribution offers…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="profile-saved" role="status">{notice}</p>}
      {!loading && !error && contributions.length === 0 && (
        <div className="report-empty-state" role="status">
          <h3>No contribution offers yet</h3>
          <p>Offers for your approved campaigns will appear here.</p>
        </div>
      )}
      {contributions.length > 0 && (
        <ul className="contribution-list">
          {contributions.map((contribution) => (
            <li key={contribution.id}>
              <article className="contribution-card">
                <div className="campaign-card-heading">
                  <div>
                    <p className="eyebrow">
                      {contribution.campaign_title} · {getContributionTypeLabel(contribution.contribution_type)}
                    </p>
                    <h3>{contribution.contributor_name}</h3>
                    {contribution.contributor_email && (
                      <a href={`mailto:${contribution.contributor_email}`}>
                        {contribution.contributor_email}
                      </a>
                    )}
                  </div>
                  <span className={`contribution-status-badge contribution-status-${contribution.status}`}>
                    {getContributionStatusLabel(contribution.status)}
                  </span>
                </div>
                {contribution.contribution_type === 'monetary' && contribution.amount && (
                  <p><strong>Intended amount:</strong> {formatCampaignAmount(contribution.amount)}</p>
                )}
                {contribution.description && <p>{contribution.description}</p>}
                <div className="moderation-action-buttons">
                  {contribution.status === 'pending' && (
                    <>
                      <button
                        className="button button-orange"
                        type="button"
                        disabled={updatingId !== null}
                        onClick={() => void handleStatusUpdate(contribution.id, 'accepted')}
                      >
                        {updatingId === contribution.id ? 'Saving…' : 'Accept offer'}
                      </button>
                      <button
                        className="button button-outline"
                        type="button"
                        disabled={updatingId !== null}
                        onClick={() => void handleStatusUpdate(contribution.id, 'declined')}
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {contribution.status === 'accepted' && (
                    <>
                      <button
                        className="button button-orange"
                        type="button"
                        disabled={updatingId !== null}
                        onClick={() => void handleStatusUpdate(contribution.id, 'fulfilled')}
                      >
                        {updatingId === contribution.id ? 'Saving…' : 'Mark fulfilled'}
                      </button>
                      <button
                        className="button button-outline"
                        type="button"
                        disabled={updatingId !== null}
                        onClick={() => void handleStatusUpdate(contribution.id, 'declined')}
                      >
                        Decline
                      </button>
                    </>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CommunityAidPage() {
  const [organisations, setOrganisations] = useState<PublicOrganisation[]>([])
  const [campaigns, setCampaigns] = useState<PublicCampaign[]>([])
  const [loadingOrganisations, setLoadingOrganisations] = useState(true)
  const [loadingCampaigns, setLoadingCampaigns] = useState(true)
  const [organisationError, setOrganisationError] = useState<string | null>(null)
  const [campaignError, setCampaignError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getVerifiedOrganisations()
      .then((loadedOrganisations) => {
        if (active) setOrganisations(loadedOrganisations)
      })
      .catch((reason: unknown) => {
        if (active) setOrganisationError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoadingOrganisations(false)
      })
    getPublicCampaigns()
      .then((loadedCampaigns) => {
        if (active) setCampaigns(loadedCampaigns)
      })
      .catch((reason: unknown) => {
        if (active) setCampaignError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoadingCampaigns(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <Layout>
      <section className="module-hero module-hero-aid">
        <div className="container home-module-grid">
          <div className="home-module-copy">
            <p className="eyebrow eyebrow-green">JENGAJAMII COMMUNITY AID</p>
            <h1>Community-led campaigns</h1>
            <p>
              Explore requests published by verified organisations after administrator review.
              Monetary targets are informational; JengaJamii does not process or hold payments.
            </p>
            <div className="hero-actions">
              <Link className="button button-green" to="/communities">Explore verified organisations</Link>
            </div>
          </div>
          <div className="home-module-visual">
            <CommunityAidIllustration />
          </div>
        </div>
      </section>
      <section className="campaign-public-section" aria-labelledby="community-campaigns-title">
        <div className="container">
          <div className="campaign-panel-heading">
            <div>
              <h2 id="community-campaigns-title">Approved campaigns</h2>
              <p>Only the latest administrator-approved campaign version is public.</p>
            </div>
          </div>
          {loadingCampaigns && <p className="report-loading" role="status">Loading approved campaigns…</p>}
          {campaignError && <p className="form-error" role="alert">{campaignError}</p>}
          {!loadingCampaigns && !campaignError && campaigns.length === 0 && (
            <div role="status">
              <EmptyStateIllustration
                variant="campaigns"
                title="No approved campaigns yet"
                description="Campaigns from verified organisations will appear here after review."
              />
            </div>
          )}
          {campaigns.length > 0 && (
            <ul className="campaign-public-list">
              {campaigns.map((campaign) => (
                <li key={campaign.id}>
                  <article className="campaign-public-card">
                    <CommunityCategoryPhoto category={campaign.category_name} />
                    <p className="eyebrow">
                      {campaign.category_name}{campaign.county_name ? ` · ${campaign.county_name}` : ''}
                    </p>
                    <h3><Link to={`/aid/campaigns/${campaign.id}`}>{campaign.title}</Link></h3>
                    <p>{campaign.summary}</p>
                    <dl className="campaign-public-meta">
                      <div><dt>Organisation</dt><dd>{campaign.organisation_name}</dd></div>
                      {campaign.target_amount && (
                        <div>
                          <dt>Indicative target</dt>
                          <dd>{formatCampaignAmount(campaign.target_amount)}</dd>
                        </div>
                      )}
                      <div>
                        <dt>Fulfilled offers</dt>
                        <dd>{campaign.fulfilled_contribution_count}</dd>
                      </div>
                      <div>
                        <dt>Organisation-confirmed direct funds</dt>
                        <dd>{formatCampaignAmount(campaign.fulfilled_monetary_amount)}</dd>
                      </div>
                    </dl>
                    {campaign.non_cash_needs && (
                      <p className="campaign-public-needs"><strong>Other needs:</strong> {campaign.non_cash_needs}</p>
                    )}
                    <Link className="text-link" to={`/aid/campaigns/${campaign.id}`}>View campaign details</Link>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <section className="organisation-public-section" aria-labelledby="verified-organisations-title">
        <div className="container">
          <div className="organisation-panel-heading">
            <div>
              <h2 id="verified-organisations-title">Verified organisations</h2>
              <p>Only profiles approved by an administrator are shown here.</p>
            </div>
          </div>
          {loadingOrganisations && <p className="report-loading" role="status">Loading verified organisations…</p>}
          {organisationError && <p className="form-error" role="alert">{organisationError}</p>}
          {!loadingOrganisations && !organisationError && organisations.length === 0 && (
            <div role="status">
              <EmptyStateIllustration
                variant="communities"
                title="No verified organisations yet"
                description="Approved organisation profiles will appear here."
              />
            </div>
          )}
          {organisations.length > 0 && (
            <ul className="organisation-public-list">
              {organisations.map((organisation) => (
                <li key={organisation.id}>
                  <article className="organisation-public-card">
                    <div className="organisation-card-identity">
                      <OrganisationIdentityMark name={organisation.name} />
                      <span className="report-status-badge report-status-verified">Verified</span>
                    </div>
                    <h3>{organisation.name}</h3>
                    {organisation.county_name && (
                      <p className="organisation-public-county">{organisation.county_name}</p>
                    )}
                    <p>{organisation.description}</p>
                    {organisation.website && (
                      <a href={organisation.website} target="_blank" rel="noopener noreferrer">
                        Visit organisation website
                      </a>
                    )}
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </Layout>
  )
}

function ImpactPage() {
  const [reports, setReports] = useState<PublicInfrastructureReport[]>([])
  const [campaigns, setCampaigns] = useState<PublicCampaign[]>([])
  const [loadingReports, setLoadingReports] = useState(true)
  const [loadingCampaigns, setLoadingCampaigns] = useState(true)
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [campaignsError, setCampaignsError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getPublicInfrastructureReports()
      .then((loadedReports) => {
        if (active) setReports(loadedReports)
      })
      .catch((reason: unknown) => {
        if (active) setReportsError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoadingReports(false)
      })
    getPublicCampaigns()
      .then((loadedCampaigns) => {
        if (active) setCampaigns(loadedCampaigns)
      })
      .catch((reason: unknown) => {
        if (active) setCampaignsError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoadingCampaigns(false)
      })

    return () => {
      active = false
    }
  }, [])

  const formatCount = (value: number) => new Intl.NumberFormat('en-KE').format(value)
  const fulfilledMonetaryAmount = campaigns.reduce(
    (total, campaign) => total + Number(campaign.fulfilled_monetary_amount),
    0,
  )
  const fulfilledContributionCount = campaigns.reduce(
    (total, campaign) => total + campaign.fulfilled_contribution_count,
    0,
  )

  return (
    <Layout>
      <section className="module-hero impact-hero">
        <div className="container impact-hero-grid">
          <div className="impact-hero-copy">
            <p className="eyebrow">TRANSPARENT COMMUNITY ACTION</p>
            <h1>Impact starts with visible action.</h1>
            <p>
              Follow public infrastructure reports and administrator-approved community campaigns.
              Fulfilled offers and direct monetary totals are reported by campaign organisations,
              not independently audited or processed by JengaJamii.
            </p>
          </div>
          <CommunityImpactIllustration />
        </div>
      </section>
      <section className="impact-overview-section" aria-labelledby="impact-overview-title">
        <div className="container">
          <h2 id="impact-overview-title">Public platform activity</h2>
          <div className="impact-metric-grid">
            <article className="impact-metric-card">
              <p className="eyebrow">INFRASTRUCTURE WATCH</p>
              <strong>
                {loadingReports ? '…' : reportsError ? '—' : formatCount(reports.length)}
              </strong>
              <p>Reports published for public viewing</p>
            </article>
            <article className="impact-metric-card">
              <p className="eyebrow">COMMUNITY AID</p>
              <strong>
                {loadingCampaigns ? '…' : campaignsError ? '—' : formatCount(campaigns.length)}
              </strong>
              <p>Campaigns approved for public viewing</p>
            </article>
            <article className="impact-metric-card">
              <p className="eyebrow">FULFILLED SUPPORT</p>
              <strong>
                {loadingCampaigns
                  ? '…'
                  : campaignsError
                    ? '—'
                    : formatCount(fulfilledContributionCount)}
              </strong>
              <p>Offers organisations have marked fulfilled</p>
            </article>
            <article className="impact-metric-card">
              <p className="eyebrow">DIRECT MONETARY SUPPORT</p>
              <strong className="impact-money-value">
                {loadingCampaigns
                  ? '…'
                  : campaignsError
                    ? '—'
                    : formatCampaignAmount(fulfilledMonetaryAmount.toFixed(2))}
              </strong>
              <p>Organisation-reported funds arranged outside JengaJamii</p>
            </article>
          </div>

          {!loadingReports && !reportsError && reports.length > 0 && (
            <div className="impact-chart-card" aria-label="Published report status distribution">
              <div className="impact-chart-head">
                <div>
                  <p className="eyebrow eyebrow-teal">REPORT LIFECYCLE BREAKDOWN</p>
                  <h3>Published report statuses</h3>
                </div>
                <span>{reports.length} total</span>
              </div>
              <div className="impact-status-bar" role="img" aria-label="Distribution of verified, referred, and resolved reports">
                {(['verified', 'referred', 'resolved'] as const).map((statusKey) => {
                  const count = reports.filter((report) => report.status === statusKey).length
                  const pct = (count / reports.length) * 100
                  if (pct === 0) return null
                  return (
                    <div
                      key={statusKey}
                      className={`impact-bar-segment seg-${statusKey}`}
                      style={{ width: `${pct}%` }}
                      title={`${getInfrastructureReportStatusLabel(statusKey)}: ${count}`}
                    />
                  )
                })}
              </div>
              <div className="impact-chart-legend">
                {(['verified', 'referred', 'resolved'] as const).map((statusKey) => {
                  const count = reports.filter((report) => report.status === statusKey).length
                  return (
                    <div key={statusKey} className="impact-legend-item">
                      <span className={`impact-legend-dot seg-${statusKey}`} aria-hidden="true" />
                      <span>{getInfrastructureReportStatusLabel(statusKey)}: <strong>{count}</strong></span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </section>
      <section className="impact-activity-section" aria-labelledby="impact-activity-title">
        <div className="container">
          <div className="organisation-panel-heading">
            <div>
              <h2 id="impact-activity-title">Recent public activity</h2>
              <p>Only published reports and approved campaigns are included.</p>
            </div>
          </div>
          <div className="impact-activity-grid">
            <section className="impact-activity-card" aria-labelledby="impact-reports-title">
              <h3 id="impact-reports-title">Infrastructure reports</h3>
              {loadingReports && <p className="report-loading" role="status">Loading published reports…</p>}
              {reportsError && <p className="form-error" role="alert">{reportsError}</p>}
              {!loadingReports && !reportsError && reports.length === 0 && (
                <p className="report-empty-state" role="status">No reports have been published yet.</p>
              )}
              {reports.length > 0 && (
                <ul className="impact-activity-list">
                  {reports.slice(0, 3).map((report) => (
                    <li key={report.id}>
                      <Link to={`/infrastructure/reports/${report.id}`}>
                        <strong>{report.title}</strong>
                        <span>
                          {report.reference} · {report.county_name ?? 'Location not specified'}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link className="text-link" to="/infrastructure">Browse public reports</Link>
            </section>
            <section className="impact-activity-card" aria-labelledby="impact-campaigns-title">
              <h3 id="impact-campaigns-title">Community campaigns</h3>
              {loadingCampaigns && <p className="report-loading" role="status">Loading approved campaigns…</p>}
              {campaignsError && <p className="form-error" role="alert">{campaignsError}</p>}
              {!loadingCampaigns && !campaignsError && campaigns.length === 0 && (
                <p className="report-empty-state" role="status">No campaigns have been approved yet.</p>
              )}
              {campaigns.length > 0 && (
                <ul className="impact-activity-list">
                  {campaigns.slice(0, 3).map((campaign) => (
                    <li key={campaign.id}>
                      <Link to={`/aid/campaigns/${campaign.id}`}>
                        <strong>{campaign.title}</strong>
                        <span>{campaign.organisation_name} · {campaign.category_name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link className="text-link" to="/aid">Browse approved campaigns</Link>
            </section>
          </div>
        </div>
      </section>
    </Layout>
  )
}

function HelpPage() {
  return (
    <Layout>
      <section className="module-hero">
        <div className="container narrow">
          <p className="eyebrow">JENGAJAMII HELP</p>
          <h1>Clear steps for taking part.</h1>
          <p>
            Learn how to report a community infrastructure concern, follow public updates
            and find verified community initiatives.
          </p>
          <div className="hero-actions">
            <Link className="button button-orange" to="/register">Create a citizen account</Link>
            <Link className="button button-outline" to="/infrastructure">Browse public reports</Link>
          </div>
        </div>
      </section>
      <section className="help-content-section" aria-labelledby="help-steps-title">
        <div className="container narrow">
          <h2 id="help-steps-title">Getting started</h2>
          <ol className="help-steps">
            <li>
              <h3>Report an infrastructure concern</h3>
              <p>Create a citizen account, describe the issue and its location, then submit it for review.</p>
              <Link className="text-link" to="/infrastructure/report">Start a report</Link>
            </li>
            <li>
              <h3>Follow public updates</h3>
              <p>Published reports appear in Infrastructure Watch after they have been reviewed and made public.</p>
              <Link className="text-link" to="/infrastructure">Open Infrastructure Watch</Link>
            </li>
            <li>
              <h3>Find community initiatives</h3>
              <p>Browse profiles approved by administrators and campaigns that have passed campaign review.</p>
              <Link className="text-link" to="/communities">Explore verified communities</Link>
            </li>
          </ol>
          <h2>Frequently asked questions</h2>
          <div className="help-faq-list">
            <details>
              <summary>Is JengaJamii an emergency or government service?</summary>
              <p>
                No. JengaJamii is an independent community platform, not an emergency service or
                official government reporting channel. For urgent danger, contact local emergency
                services or the relevant local authorities.
              </p>
            </details>
            <details>
              <summary>When does a report appear publicly?</summary>
              <p>
                Reports are private until they have been reviewed and explicitly published.
                Your own submissions and their status are available from your account.
              </p>
            </details>
            <details>
              <summary>Does JengaJamii process campaign payments?</summary>
              <p>
                No. Campaign monetary targets are informational only. Contact the verified
                organisation directly to confirm its needs and arrangements; do not send money
                through JengaJamii.
              </p>
            </details>
            <details>
              <summary>How can an organisation publish a campaign?</summary>
              <p>
                A representative must apply for organisation verification. Once approved, the
                organisation can submit campaigns for administrator review before they appear publicly.
              </p>
              <Link className="text-link" to="/aid">Learn about Community Aid</Link>
            </details>
          </div>
        </div>
      </section>
    </Layout>
  )
}

function CommunityCampaignDetailPage() {
  const { user, loading: authLoading } = useAuth()
  const { campaignId: campaignIdParam } = useParams()
  const campaignId = Number(campaignIdParam)
  const campaignIdIsValid = Number.isSafeInteger(campaignId) && campaignId > 0
  const [result, setResult] = useState<{
    campaignId: number
    campaign?: PublicCampaign
    error?: string
  } | null>(null)
  const loading = campaignIdIsValid && result?.campaignId !== campaignId
  const campaign = result?.campaignId === campaignId ? result.campaign : null
  const error = campaignIdIsValid
    ? (result?.campaignId === campaignId ? result.error : null)
    : 'This campaign could not be found.'
  const fulfilledAmount = campaign ? Number(campaign.fulfilled_monetary_amount) : 0
  const monetaryTarget = campaign?.target_amount ? Number(campaign.target_amount) : null
  const targetProgress = monetaryTarget && monetaryTarget > 0
    ? Math.min(100, Math.round((fulfilledAmount / monetaryTarget) * 100))
    : 0

  useEffect(() => {
    if (!campaignIdIsValid) return
    let active = true
    getPublicCampaign(campaignId)
      .then((loadedCampaign) => {
        if (active) setResult({ campaignId, campaign: loadedCampaign })
      })
      .catch((reason: unknown) => {
        if (active) setResult({ campaignId, error: formatApiError(reason) })
      })

    return () => {
      active = false
    }
  }, [campaignId, campaignIdIsValid])

  return (
    <Layout>
      <section className="campaign-detail-section">
        <div className="container campaign-detail-card">
          <Link className="text-link" to="/aid">← Back to Community Aid</Link>
          {loading && <p className="report-loading" role="status">Loading campaign…</p>}
          {error && (
            <div className="report-empty-state" role="alert">
              <h1>Campaign unavailable</h1>
              <p>{error}</p>
            </div>
          )}
          {!loading && !error && campaign && (
            <>
              <CommunityCategoryPhoto category={campaign.category_name} />
              <p className="eyebrow">
                {campaign.category_name}{campaign.county_name ? ` · ${campaign.county_name}` : ''}
              </p>
              <h1>{campaign.title}</h1>
              <p className="campaign-detail-summary">{campaign.summary}</p>
              <p className="campaign-detail-organisation">
                Published by <strong>{campaign.organisation_name}</strong>
                {campaign.organisation_website && (
                  <> · <a href={campaign.organisation_website} target="_blank" rel="noopener noreferrer">Organisation website</a></>
                )}
              </p>
              {campaign.target_amount && (
                <p className="campaign-target">
                  Indicative target: <strong>{formatCampaignAmount(campaign.target_amount)}</strong>
                </p>
              )}
              <section className="campaign-progress" aria-labelledby="campaign-progress-title">
                <h2 id="campaign-progress-title">Organisation-reported fulfilled support</h2>
                <p>
                  Direct monetary contributions marked fulfilled by the organisation:
                  {' '}<strong>{formatCampaignAmount(campaign.fulfilled_monetary_amount)}</strong>
                </p>
                {monetaryTarget && monetaryTarget > 0 && (
                  <>
                    <progress
                      max={100}
                      value={targetProgress}
                      aria-label={`Organisation-reported progress: ${targetProgress}% of monetary target`}
                    />
                    <p>
                      {targetProgress}% of the informational monetary target
                      {' '}({formatCampaignAmount(campaign.fulfilled_monetary_amount)} of
                      {' '}{formatCampaignAmount(campaign.target_amount)})
                    </p>
                  </>
                )}
                <p>
                  {campaign.fulfilled_contribution_count} fulfilled
                  {' '}{campaign.fulfilled_contribution_count === 1 ? 'offer' : 'offers'} across all support types.
                  These totals are reported by the organisation; JengaJamii does not process or independently verify transfers.
                </p>
              </section>
              <section className="campaign-detail-description">
                <h2>About this campaign</h2>
                <p>{campaign.description}</p>
              </section>
              {campaign.non_cash_needs && (
                <section className="campaign-detail-needs">
                  <h2>Non-cash needs</h2>
                  <p>{campaign.non_cash_needs}</p>
                </section>
              )}
              <p className="campaign-policy-note">
                Monetary offers are pledges only. Contributors arrange transfers directly with the organisation;
                JengaJamii never receives or holds funds.
              </p>
              <section className="campaign-contribution-offer" aria-labelledby="campaign-contribution-title">
                <h2 id="campaign-contribution-title">Offer support</h2>
                {authLoading ? (
                  <p className="report-loading" role="status">Checking your account…</p>
                ) : user?.role === 'citizen' ? (
                  <CampaignContributionForm campaignId={campaign.id} />
                ) : user ? (
                  <p className="campaign-policy-note">
                    Contribution offers are available to signed-in citizen accounts.
                  </p>
                ) : (
                  <p>
                    <Link className="text-link" to="/login">Sign in</Link>
                    {' '}with a citizen account to offer money, goods, services or volunteer time.
                  </p>
                )}
              </section>
            </>
          )}
        </div>
      </section>
    </Layout>
  )
}

function CampaignContributionForm({ campaignId }: { campaignId: number }) {
  const [contributionType, setContributionType] = useState<ContributionType>('monetary')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    const input: ContributionInput = {
      contribution_type: contributionType,
      amount: contributionType === 'monetary' ? amount.trim() || null : null,
      description: description.trim(),
    }
    try {
      await createCampaignContribution(campaignId, input)
      setAmount('')
      setDescription('')
      setNotice(
        contributionType === 'monetary'
          ? 'Your pledge was sent to the organisation. Arrange any transfer directly with them.'
          : 'Your support offer was sent to the organisation for review.',
      )
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="contribution-form" onSubmit={handleSubmit}>
      <p>
        Only organisation-confirmed fulfilled offers appear in public progress. Your name, account
        email and offer details are shared with this verified organisation, not shown publicly.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="profile-saved" role="status">{notice}</p>}
      <label>
        Type of support
        <select
          value={contributionType}
          onChange={(event) => {
            const selectedType = event.target.value
            if (
              selectedType === 'monetary'
              || selectedType === 'goods'
              || selectedType === 'services'
              || selectedType === 'volunteer'
            ) {
              setContributionType(selectedType)
            }
          }}
        >
          <option value="monetary">Monetary pledge (KES, arranged directly)</option>
          <option value="goods">Goods</option>
          <option value="services">Services</option>
          <option value="volunteer">Volunteer time</option>
        </select>
      </label>
      {contributionType === 'monetary' && (
        <label>
          Intended amount in KES
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
      )}
      <label>
        {contributionType === 'monetary' ? 'Message (optional)' : 'Describe your offer'}
        <textarea
          rows={3}
          required={contributionType !== 'monetary'}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>
      {contributionType === 'monetary' && (
        <p className="campaign-policy-note">
          This records an intention only. JengaJamii does not collect, process or hold money.
        </p>
      )}
      <button className="button button-orange" type="submit" disabled={submitting}>
        {submitting ? 'Sending offer…' : 'Send offer to organisation'}
      </button>
    </form>
  )
}

function InfrastructureModerationPanel({ canPublish }: { canPublish: boolean }) {
  const [reports, setReports] = useState<InfrastructureModerationReport[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatingReportId, setUpdatingReportId] = useState<number | null>(null)
  const [statusNotes, setStatusNotes] = useState<Record<number, string>>({})

  useEffect(() => {
    let active = true
    getInfrastructureModerationReports()
      .then((loadedReports) => {
        if (active) setReports(loadedReports)
      })
      .catch((reason: unknown) => {
        if (active) setError(formatApiError(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function refreshReports() {
    setReports(await getInfrastructureModerationReports())
  }

  async function handleStatusTransition(
    reportId: number,
    status: InfrastructureReportStatus,
  ) {
    setError(null)
    setUpdatingReportId(reportId)
    try {
      const note = statusNotes[reportId]?.trim()
      await transitionInfrastructureReportStatus(reportId, status, note || undefined)
      setStatusNotes((current) => ({ ...current, [reportId]: '' }))
      await refreshReports()
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setUpdatingReportId(null)
    }
  }

  async function handlePublicationChange(reportId: number, isPublic: boolean) {
    setError(null)
    setUpdatingReportId(reportId)
    try {
      await publishInfrastructureReport(reportId, isPublic)
      await refreshReports()
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setUpdatingReportId(null)
    }
  }

  return (
    <section className="moderation-panel" aria-labelledby="moderation-reports-title">
      <div className="moderation-panel-heading">
        <div>
          <h2 id="moderation-reports-title">Infrastructure report moderation</h2>
          <p>Review reports and record status changes. Only administrators can publish verified, referred, or resolved reports.</p>
        </div>
        {!loading && !error && (
          <span>{reports.length} {reports.length === 1 ? 'report' : 'reports'}</span>
        )}
      </div>
      {loading && <p className="report-loading" role="status">Loading reports for review…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && reports.length === 0 && (
        <div className="report-empty-state" role="status">
          <h3>No reports to review</h3>
          <p>New infrastructure submissions will appear here.</p>
        </div>
      )}
      {reports.length > 0 && (
        <ul className="moderation-report-list">
          {reports.map((report) => (
            <li key={report.id}>
              <article className="moderation-report-card">
                <div className="moderation-report-heading">
                  <div>
                    <p className="eyebrow">{report.reference} · {report.category_name}</p>
                    <h3>{report.title}</h3>
                  </div>
                  <span className={`report-status-badge report-status-${report.status}`}>
                    {getInfrastructureReportStatusLabel(report.status)}
                  </span>
                </div>
                <p className="citizen-report-description">{report.description}</p>
                <dl className="citizen-report-meta">
                  <div><dt>Location</dt><dd>{getInfrastructureReportLocation(report)}</dd></div>
                  <div><dt>Submitted</dt><dd>{formatReportDate(report.submitted_at)}</dd></div>
                </dl>
                <section className="citizen-report-history" aria-label={`Status history for ${report.reference}`}>
                  <h4>Status history</h4>
                  <ol>
                    {report.status_history.map((entry, index) => (
                      <li key={`${entry.changed_at}-${entry.new_status}-${index}`}>
                        <div>
                          <strong>{getInfrastructureReportStatusLabel(entry.new_status)}</strong>
                          {entry.previous_status && (
                            <span> from {getInfrastructureReportStatusLabel(entry.previous_status)}</span>
                          )}
                        </div>
                        <p>{entry.note || 'Status updated.'}</p>
                        <time dateTime={entry.changed_at}>{formatReportTimestamp(entry.changed_at)}</time>
                      </li>
                    ))}
                  </ol>
                </section>
                {report.allowed_transitions.length > 0 && (
                  <div className="moderation-actions">
                    <label htmlFor={`moderation-note-${report.id}`}>
                      Status note <span className="optional-label">(optional)</span>
                      <textarea
                        id={`moderation-note-${report.id}`}
                        value={statusNotes[report.id] ?? ''}
                        onChange={(event) => {
                          const note = event.target.value
                          setStatusNotes((current) => ({ ...current, [report.id]: note }))
                        }}
                        disabled={updatingReportId !== null}
                      />
                    </label>
                    <div className="moderation-action-buttons">
                      {report.allowed_transitions.map((nextStatus) => (
                        <button
                          className="button button-outline"
                          key={nextStatus}
                          type="button"
                          onClick={() => void handleStatusTransition(report.id, nextStatus)}
                          disabled={updatingReportId !== null}
                        >
                          {updatingReportId === report.id
                            ? 'Updating…'
                            : `Mark ${getInfrastructureReportStatusLabel(nextStatus).toLowerCase()}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="moderation-publication">
                  <span>{report.is_public ? 'Published publicly' : 'Private report'}</span>
                  {canPublish && report.publication_eligible && (
                    <button
                      className="button button-orange"
                      type="button"
                      onClick={() => void handlePublicationChange(report.id, !report.is_public)}
                      disabled={updatingReportId !== null}
                    >
                      {updatingReportId === report.id
                        ? 'Updating…'
                        : report.is_public
                          ? 'Remove from public listings'
                          : 'Publish report'}
                    </button>
                  )}
                  {canPublish && !report.publication_eligible && report.status === 'rejected' && (
                    <span>Rejected reports cannot be published.</span>
                  )}
                  {canPublish
                    && !report.publication_eligible
                    && report.status !== 'rejected' && (
                    <span>Publication available after verification.</span>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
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

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts: ReactNode[] = []
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>)
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={key++}>{token.slice(1, -1)}</code>)
    }
    lastIndex = pattern.lastIndex
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }
  return parts
}

function FormattedAssistantResponse({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let bulletItems: string[] = []
  let orderedItems: string[] = []
  let paragraphLines: string[] = []
  let key = 0

  function flushParagraph() {
    if (paragraphLines.length > 0) {
      blocks.push(<p key={key++}>{renderInlineMarkdown(paragraphLines.join(' '))}</p>)
      paragraphLines = []
    }
  }

  function flushLists() {
    if (bulletItems.length > 0) {
      blocks.push(
        <ul key={key++}>
          {bulletItems.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>,
      )
      bulletItems = []
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol key={key++}>
          {orderedItems.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>,
      )
      orderedItems = []
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flushParagraph()
      flushLists()
      continue
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/)
    if (headingMatch) {
      flushParagraph()
      flushLists()
      blocks.push(<h4 key={key++}>{renderInlineMarkdown(headingMatch[1])}</h4>)
      continue
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/)
    if (bulletMatch) {
      flushParagraph()
      if (orderedItems.length > 0) flushLists()
      bulletItems.push(bulletMatch[1])
      continue
    }

    const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/)
    if (orderedMatch) {
      flushParagraph()
      if (bulletItems.length > 0) flushLists()
      orderedItems.push(orderedMatch[1])
      continue
    }

    flushLists()
    paragraphLines.push(line)
  }

  flushParagraph()
  flushLists()

  return <div className="assistant-formatted">{blocks}</div>
}

const ASSISTANT_SUGGESTIONS: Record<AssistantTask, Record<AssistantLanguage, string[]>> = {
  guidance: {
    en: [
      'What does JengaJamii do and how does it work?',
      'How are infrastructure reports verified and published?',
      'How do organisations apply for verification?',
    ],
    sw: [
      'JengaJamii inafanya kazi gani?',
      'Ripoti za miundombinu zinathibitishwa vipi?',
      'Mashirika yanaweza kuomba uthibitisho vipi?',
    ],
  },
  report_draft: {
    en: [
      'Help me draft a report about a flooded road with blocked drainage.',
      'Help me report broken streetlights near a local primary school.',
      'Draft a report for a damaged footbridge used by commuters.',
    ],
    sw: [
      'Nisaidie kuandika ripoti kuhusu barabara iliyofurika na mitaro iliyoziba.',
      'Nisaidie kuripoti taa za barabarani zilizoharibika karibu na shule.',
    ],
  },
  campaign_draft: {
    en: [
      'Draft a campaign for clean water tanks at a community health centre.',
      'Draft a campaign requesting school desks and volunteer carpenters.',
    ],
    sw: [
      'Andaa kampeni ya matangi ya maji safi kwa kituo cha afya cha jamii.',
      'Andaa kampeni ya kuomba madawati ya shule na wajitoleaji.',
    ],
  },
}

function AssistantPage() {
  const { user, loading } = useAuth()
  const { lang } = useLanguage()
  const { showToast } = useToast()
  const [task, setTask] = useState<AssistantTask>('guidance')
  const [language, setLanguage] = useState<AssistantLanguage>(lang)
  const [message, setMessage] = useState('')
  const [response, setResponse] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)

  if (loading) {
    return <Layout><div className="container loading-state" role="status">Loading assistant…</div></Layout>
  }
  if (!user) return <Navigate to="/login?next=/assistant" replace />

  const canDraftCampaign = user.role === 'organisation'
  const suggestions = ASSISTANT_SUGGESTIONS[task][language]

  async function submitMessage() {
    setError(null)
    setResponse('')
    setCopied(false)
    setSubmitting(true)
    try {
      const result = await sendAssistantMessage({ task, language, message: message.trim() })
      setResponse(result.response)
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  function handleSubmitEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (message.trim().length < 3) {
      setError('Enter at least three characters before asking the assistant.')
      return
    }
    void submitMessage()
  }

  async function copyResponse() {
    if (!response) return
    try {
      await navigator.clipboard.writeText(response)
      setCopied(true)
      showToast('Draft copied to clipboard.')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Layout>
      <section className="assistant-section">
        <div className="container">
          <div className="assistant-header">
            <div>
              <p className="eyebrow eyebrow-teal">JENGAJAMII ASSISTANT · ENGLISH &amp; KISWAHILI</p>
              <h1>Plan community action</h1>
              <p className="auth-intro">
                Get clear platform guidance or draft structured infrastructure reports and community campaigns.
              </p>
            </div>
            {task === 'report_draft' && (
              <Link className="button button-outline" to="/infrastructure/report">
                Open report form →
              </Link>
            )}
          </div>

          <div className="assistant-workspace">
            <div className="assistant-card assistant-composer">
              {error && <p className="form-error" role="alert">{error}</p>}
              <form onSubmit={handleSubmitEvent}>
                <div className="assistant-controls-row">
                  <label>
                    Mode
                    <select value={task} onChange={(event) => setTask(event.target.value as AssistantTask)}>
                      <option value="guidance">Platform guidance</option>
                      <option value="report_draft">Draft an infrastructure report</option>
                      {canDraftCampaign && <option value="campaign_draft">Draft a community campaign</option>}
                    </select>
                  </label>
                  <label>
                    Language
                    <select value={language} onChange={(event) => setLanguage(event.target.value as AssistantLanguage)}>
                      <option value="en">English</option>
                      <option value="sw">Kiswahili</option>
                    </select>
                  </label>
                </div>

                <div className="assistant-suggestions">
                  <span className="assistant-suggestions-label">Try a starter prompt:</span>
                  <div className="assistant-chip-row">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        className="assistant-chip"
                        onClick={() => setMessage(suggestion)}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>

                <label>
                  What would you like help with?
                  <textarea
                    rows={6}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={
                      task === 'report_draft'
                        ? 'Describe the infrastructure issue, area and observed impact…'
                        : task === 'campaign_draft'
                          ? 'Describe the community need and available information…'
                          : 'Ask how JengaJamii reporting or community support works…'
                    }
                  />
                </label>

                <div className="assistant-submit-row">
                  <button className="button button-orange" type="submit" disabled={submitting}>
                    {submitting ? 'Preparing response…' : 'Ask assistant'}
                  </button>
                  {message && (
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={submitting}
                      onClick={() => {
                        setMessage('')
                        setError(null)
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="assistant-card assistant-output-panel" aria-live="polite">
              <div className="assistant-output-header">
                <p className="eyebrow eyebrow-teal">
                  {submitting ? 'PREPARING DRAFT…' : response ? 'ASSISTANT RESPONSE' : 'RESPONSE WORKSPACE'}
                </p>
                {response && (
                  <button type="button" className="assistant-copy-btn" onClick={() => void copyResponse()}>
                    {copied ? 'Copied!' : 'Copy text'}
                  </button>
                )}
              </div>

              {submitting ? (
                <div className="assistant-skeleton" role="status">
                  <div className="assistant-skeleton-line wide" />
                  <div className="assistant-skeleton-line" />
                  <div className="assistant-skeleton-line" />
                  <div className="assistant-skeleton-line short" />
                </div>
              ) : response ? (
                <article className="assistant-response">
                  <FormattedAssistantResponse text={response} />
                </article>
              ) : (
                <div className="assistant-empty">
                  <h3>Your structured answer or draft will appear here</h3>
                  <p>
                    Choose a mode and language on the left, click a starter prompt or type your own
                    question, and review the formatted guidance before using it.
                  </p>
                </div>
              )}

              <p className="assistant-disclaimer">
                Review every draft before use. The assistant does not submit reports or campaigns,
                process payments or replace local emergency services.
              </p>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/assistant" element={<AssistantPage />} />
      <Route path="/infrastructure" element={<InfrastructurePage />} />
      <Route path="/infrastructure/report" element={<ProtectedReportRoute />} />
      <Route
        path="/infrastructure/reports/:reportId"
        element={<InfrastructureReportDetailPage />}
      />
      <Route
        path="/aid"
        element={<CommunityAidPage />}
      />
      <Route
        path="/aid/campaigns/:campaignId"
        element={<CommunityCampaignDetailPage />}
      />
      <Route path="/communities" element={<ExploreCommunitiesPage />} />
      <Route path="/impact" element={<ImpactPage />} />
      <Route path="/help" element={<HelpPage />} />
      <Route path="/about" element={<AboutPage />} />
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
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  )
}
