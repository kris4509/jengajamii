import { Link, Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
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
          <Link className="nav-login" to="/login">Sign in</Link>
        </div>
      </header>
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

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/infrastructure"
        element={<ModulePage title="Infrastructure Watch" description="Document damaged or neglected public infrastructure and follow approved reports as they progress." />}
      />
      <Route
        path="/infrastructure/report"
        element={<SimplePage title="Report an issue" description="Report submission will be available after account authentication is implemented." />}
      />
      <Route
        path="/aid"
        element={<ModulePage title="Community Aid" description="Explore assistance campaigns submitted by verified organisations in the JengaJamii community." />}
      />
      <Route
        path="/about"
        element={<SimplePage title="About JengaJamii" description="JengaJamii helps communities report needs, coordinate assistance and strengthen accountability." />}
      />
      <Route path="/login" element={<SimplePage title="Sign in" description="Account authentication is being implemented in the next development phase." />} />
      <Route path="/register" element={<SimplePage title="Create an account" description="Citizen and organisation registration is being implemented in the authentication phase." />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
