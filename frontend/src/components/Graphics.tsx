import type { ReactNode } from 'react'

export function PillarIcon({ kind }: { kind: 'report' | 'support' | 'build' }) {
  if (kind === 'report') {
    return (
      <svg className="pillar-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect width="48" height="48" rx="14" fill="#E8F6F4" />
        <path
          d="M24 11C18.477 11 14 15.477 14 21C14 28.25 24 37 24 37C24 37 34 28.25 34 21C34 15.477 29.523 11 24 11Z"
          stroke="#123B68"
          strokeWidth="2.4"
          fill="#13A99A"
          fillOpacity="0.18"
        />
        <circle cx="24" cy="21" r="3.6" fill="#F5A623" stroke="#123B68" strokeWidth="2" />
      </svg>
    )
  }

  if (kind === 'support') {
    return (
      <svg className="pillar-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect width="48" height="48" rx="14" fill="#EAF7EF" />
        <path
          d="M14 25.5L19.5 20L24 23.5L28.5 19L34 24.5"
          stroke="#159447"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16 28.5C18.5 32 21.5 34 24 34C26.5 34 29.5 32 32 28.5"
          stroke="#123B68"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="24" cy="15.5" r="3" fill="#F5A623" />
      </svg>
    )
  }

  return (
    <svg className="pillar-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#EEF3F9" />
      <path d="M13 33H35" stroke="#123B68" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="16" y="21" width="6" height="12" rx="1.5" fill="#13A99A" />
      <rect x="24" y="15" width="8" height="18" rx="1.5" fill="#123B68" />
      <path d="M26 19H30M26 23H30M26 27H30" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="19" cy="16" r="2.5" fill="#F5A623" />
    </svg>
  )
}

export function HeroCommunityIllustration() {
  return (
    <div className="hero-graphic-shell">
      <svg
        className="hero-svg"
        viewBox="0 0 640 480"
        fill="none"
        role="img"
        aria-label="Illustration of a Kenyan community with a school, health facility, paved road, solar streetlight, and neighbours collaborating"
      >
        <defs>
          <linearGradient id="jjSky" x1="0" y1="0" x2="0" y2="340" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DCEEF3" />
            <stop offset="100%" stopColor="#F5FAF8" />
          </linearGradient>
          <linearGradient id="jjHillBack" x1="0" y1="200" x2="640" y2="330" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9ED4C9" />
            <stop offset="100%" stopColor="#72BFB0" />
          </linearGradient>
          <linearGradient id="jjHillFront" x1="0" y1="260" x2="640" y2="420" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E9E56" />
            <stop offset="100%" stopColor="#159447" />
          </linearGradient>
          <linearGradient id="jjRoad" x1="320" y1="300" x2="320" y2="480" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#18477A" />
            <stop offset="100%" stopColor="#0E2E52" />
          </linearGradient>
        </defs>

        {/* Sky & Warm Arc */}
        <rect width="640" height="480" rx="28" fill="url(#jjSky)" />
        <path
          d="M84 190C150 92 260 54 378 72C460 85 524 134 558 192"
          stroke="#F5A623"
          strokeWidth="12"
          strokeLinecap="round"
          strokeOpacity="0.88"
          className="graphic-arc"
        />
        <circle cx="516" cy="108" r="32" fill="#F5A623" fillOpacity="0.22" />
        <circle cx="516" cy="108" r="20" fill="#F5A623" />

        {/* Distant Hills / Highland Silhouette */}
        <path
          d="M0 282C90 225 182 222 276 266C358 304 446 218 548 232C588 238 616 256 640 270V340H0V282Z"
          fill="url(#jjHillBack)"
        />

        {/* School Building (left-center) */}
        <g transform="translate(88 182)">
          <rect x="0" y="34" width="144" height="72" rx="6" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.5" />
          <path d="M-8 36L72 6L152 36H-8Z" fill="#123B68" />
          <rect x="44" y="18" width="56" height="14" rx="4" fill="#F5A623" />
          <text x="72" y="28" textAnchor="middle" fill="#123B68" fontSize="9" fontWeight="800" fontFamily="Manrope, sans-serif">
            SCHOOL
          </text>
          <rect x="16" y="52" width="22" height="22" rx="3" fill="#D5ECEA" stroke="#13A99A" strokeWidth="1.5" />
          <rect x="106" y="52" width="22" height="22" rx="3" fill="#D5ECEA" stroke="#13A99A" strokeWidth="1.5" />
          <rect x="58" y="56" width="28" height="50" rx="3" fill="#13A99A" />
          {/* Flagpole */}
          <line x1="160" y1="-10" x2="160" y2="106" stroke="#123B68" strokeWidth="2.5" />
          <rect x="160" y="-10" width="22" height="14" rx="2" fill="#159447" />
        </g>

        {/* Health Facility (right) */}
        <g transform="translate(412 186)">
          <rect x="0" y="28" width="148" height="74" rx="6" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.5" />
          <rect x="0" y="20" width="148" height="12" rx="3" fill="#13A99A" />
          <rect x="40" y="2" width="68" height="22" rx="5" fill="#123B68" />
          <text x="74" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="800" fontFamily="Manrope, sans-serif">
            CLINIC
          </text>
          <rect x="65" y="42" width="18" height="6" rx="1.5" fill="#159447" />
          <rect x="71" y="36" width="6" height="18" rx="1.5" fill="#159447" />
          <rect x="16" y="54" width="22" height="22" rx="3" fill="#DCEEF3" stroke="#123B68" strokeWidth="1.5" />
          <rect x="110" y="54" width="22" height="22" rx="3" fill="#DCEEF3" stroke="#123B68" strokeWidth="1.5" />
          <rect x="60" y="64" width="28" height="38" rx="3" fill="#123B68" />
        </g>

        {/* Foreground Green Hills */}
        <path
          d="M0 308C120 274 220 284 316 306C424 330 532 282 640 302V480H0V308Z"
          fill="url(#jjHillFront)"
        />
        <path
          d="M0 344C144 318 258 340 370 364C482 388 570 348 640 356V480H0V344Z"
          fill="#127A3B"
          fillOpacity="0.45"
        />

        {/* Winding Paved Community Road */}
        <path
          d="M276 296C296 346 210 388 184 480H438C408 396 348 352 336 296H276Z"
          fill="url(#jjRoad)"
        />
        <path
          d="M306 308C316 356 276 402 288 470"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeDasharray="12 12"
          strokeLinecap="round"
        />

        {/* Solar Streetlight */}
        <g transform="translate(370 250)">
          <line x1="0" y1="0" x2="0" y2="74" stroke="#123B68" strokeWidth="4" strokeLinecap="round" />
          <path d="M-12 0H12" stroke="#123B68" strokeWidth="4" strokeLinecap="round" />
          <rect x="-14" y="-8" width="18" height="7" rx="2" fill="#13A99A" />
          <circle cx="12" cy="4" r="5" fill="#F5A623" />
        </g>

        {/* Trees */}
        <g transform="translate(52 258)">
          <rect x="14" y="34" width="6" height="28" rx="2" fill="#123B68" />
          <ellipse cx="17" cy="24" rx="22" ry="18" fill="#159447" />
          <ellipse cx="26" cy="28" rx="14" ry="12" fill="#13A99A" fillOpacity="0.7" />
        </g>
        <g transform="translate(556 266)">
          <rect x="14" y="32" width="6" height="24" rx="2" fill="#123B68" />
          <ellipse cx="17" cy="22" rx="20" ry="16" fill="#159447" />
        </g>

        {/* Community Members Collaborating */}
        <g className="graphic-float">
          {/* Person 1 (left) */}
          <circle cx="164" cy="360" r="13" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.5" />
          <path d="M144 410C144 388 152 376 164 376C176 376 184 388 184 410" fill="#123B68" />
          <path d="M150 382L134 366" stroke="#F5A623" strokeWidth="6" strokeLinecap="round" />

          {/* Person 2 (center-right) */}
          <circle cx="458" cy="356" r="14" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.5" />
          <path d="M436 412C436 388 446 374 458 374C470 374 480 388 480 412" fill="#13A99A" />
          <path d="M440 382L422 368" stroke="#123B68" strokeWidth="6" strokeLinecap="round" />

          {/* Person 3 (far right) */}
          <circle cx="516" cy="368" r="12" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.5" />
          <path d="M498 416C498 396 506 384 516 384C526 384 534 396 534 416" fill="#F5A623" />
        </g>
      </svg>

      <div className="hero-floating-card hero-card-top">
        <span className="hero-badge-dot teal" aria-hidden="true"></span>
        <div>
          <strong>Infrastructure Watch</strong>
          <small>Verified local issue tracking</small>
        </div>
      </div>

      <div className="hero-floating-card hero-card-bottom">
        <span className="hero-badge-dot green" aria-hidden="true"></span>
        <div>
          <strong>Community Aid</strong>
          <small>Transparent verified campaigns</small>
        </div>
      </div>
    </div>
  )
}

export function InfrastructureWatchIllustration() {
  return (
    <svg
      className="module-svg"
      viewBox="0 0 420 280"
      fill="none"
      role="img"
      aria-label="Illustration of infrastructure mapping, road and drainage monitoring, and status verification"
    >
      <rect width="420" height="280" rx="20" fill="#EEF6F8" />
      {/* Map grid */}
      <path d="M40 70H380M40 140H380M40 210H380M110 30V250M210 30V250M310 30V250" stroke="#D5E6EC" strokeWidth="1.5" />
      {/* Road curve */}
      <path d="M36 226C116 196 154 128 228 118C302 108 334 62 392 48" stroke="#123B68" strokeWidth="22" strokeLinecap="round" />
      <path d="M36 226C116 196 154 128 228 118C302 108 334 62 392 48" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="10 10" strokeLinecap="round" />

      {/* Bridge / Drainage culvert */}
      <rect x="190" y="96" width="56" height="44" rx="8" fill="#13A99A" stroke="#123B68" strokeWidth="2.5" />
      <path d="M202 112H234M202 124H234" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />

      {/* Location pins */}
      <g transform="translate(106 118)">
        <circle cx="0" cy="0" r="22" fill="#F5A623" fillOpacity="0.22" />
        <path
          d="M0 -20C-9.9 -20 -18 -11.9 -18 -2C-18 10.5 0 24 0 24C0 24 18 10.5 18 -2C18 -11.9 9.9 -20 0 -20Z"
          fill="#F5A623"
          stroke="#123B68"
          strokeWidth="2.5"
        />
        <circle cx="0" cy="-2" r="5.5" fill="#123B68" />
      </g>

      <g transform="translate(314 146)">
        <rect x="-46" y="-22" width="92" height="44" rx="10" fill="#FFFFFF" stroke="#13A99A" strokeWidth="2" />
        <circle cx="-24" cy="0" r="8" fill="#13A99A" />
        <path d="M-28 0L-25 3L-20 -3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="-8" y="-7" width="42" height="5" rx="2.5" fill="#123B68" />
        <rect x="-8" y="3" width="28" height="5" rx="2.5" fill="#8BA2B5" />
      </g>
    </svg>
  )
}

export function CommunityAidIllustration() {
  return (
    <svg
      className="module-svg"
      viewBox="0 0 420 280"
      fill="none"
      role="img"
      aria-label="Illustration of verified community organisations, volunteers, and shared aid"
    >
      <rect width="420" height="280" rx="20" fill="#EEF8F1" />
      <circle cx="210" cy="140" r="98" fill="#DCF2E3" />
      <circle cx="210" cy="140" r="72" fill="#FFFFFF" stroke="#159447" strokeWidth="2" strokeDasharray="6 6" />

      {/* Aid crate / community support */}
      <g transform="translate(166 106)">
        <rect x="0" y="18" width="88" height="64" rx="10" fill="#123B68" />
        <rect x="0" y="12" width="88" height="16" rx="5" fill="#159447" />
        <rect x="38" y="36" width="12" height="30" rx="3" fill="#FFFFFF" />
        <rect x="29" y="45" width="30" height="12" rx="3" fill="#FFFFFF" />
      </g>

      {/* Volunteers left & right */}
      <g transform="translate(76 114)">
        <circle cx="22" cy="18" r="14" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.5" />
        <path d="M2 66C2 46 10 36 22 36C34 36 42 46 42 66" fill="#159447" />
      </g>
      <g transform="translate(300 114)">
        <circle cx="22" cy="18" r="14" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.5" />
        <path d="M2 66C2 46 10 36 22 36C34 36 42 46 42 66" fill="#F5A623" />
      </g>

      {/* Progress pill */}
      <g transform="translate(122 216)">
        <rect width="176" height="32" rx="16" fill="#FFFFFF" stroke="#CDE6D5" strokeWidth="2" />
        <rect x="14" y="12" width="108" height="8" rx="4" fill="#159447" />
        <rect x="126" y="12" width="36" height="8" rx="4" fill="#DCEEE2" />
      </g>
    </svg>
  )
}

export function EmptyStateIllustration({
  variant,
  title,
  description,
  action,
}: {
  variant: 'reports' | 'campaigns' | 'contributions' | 'notifications' | 'communities'
  title: string
  description: string
  action?: ReactNode
}) {
  const accent = variant === 'campaigns' || variant === 'contributions' || variant === 'communities'
    ? '#159447'
    : '#13A99A'

  return (
    <div className="empty-state-illustrated">
      <svg className="empty-state-svg" viewBox="0 0 160 110" fill="none" aria-hidden="true">
        <rect x="14" y="14" width="132" height="82" rx="16" fill="#F4F8FA" stroke="#DCE6EC" strokeWidth="2" />
        <circle cx="80" cy="48" r="22" fill={accent} fillOpacity="0.14" />
        {variant === 'reports' && (
          <>
            <path
              d="M80 32C72.8 32 67 37.8 67 45C67 54.4 80 65 80 65C80 65 93 54.4 93 45C93 37.8 87.2 32 80 32Z"
              stroke="#123B68"
              strokeWidth="2.4"
              fill="#FFFFFF"
            />
            <circle cx="80" cy="45" r="4" fill="#F5A623" />
          </>
        )}
        {(variant === 'campaigns' || variant === 'contributions') && (
          <>
            <rect x="64" y="36" width="32" height="24" rx="5" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.4" />
            <path d="M72 48H88M80 40V56" stroke="#159447" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {variant === 'notifications' && (
          <>
            <path
              d="M70 54H90L87 43C87 38.5 83.9 35 80 35C76.1 35 73 38.5 73 43L70 54Z"
              fill="#FFFFFF"
              stroke="#123B68"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="80" cy="59" r="3" fill="#F5A623" />
          </>
        )}
        {variant === 'communities' && (
          <>
            <circle cx="71" cy="45" r="6" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.2" />
            <circle cx="89" cy="45" r="6" fill="#FFFFFF" stroke="#123B68" strokeWidth="2.2" />
            <path d="M62 60C62 54 66 51 71 51C76 51 80 54 80 60" stroke="#159447" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M80 60C80 54 84 51 89 51C94 51 98 54 98 60" stroke="#123B68" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        <rect x="48" y="78" width="64" height="6" rx="3" fill="#DCE6EC" />
      </svg>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  )
}
