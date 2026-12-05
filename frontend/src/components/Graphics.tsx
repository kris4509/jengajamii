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

        {/* Homes and gardens connect the public facilities into one neighbourhood. */}
        <g transform="translate(254 248)">
          <path d="M0 25L40 0L80 25V62H0V25Z" fill="#F8F3E9" stroke="#123B68" strokeWidth="2" />
          <path d="M-5 26L40 -3L85 26" stroke="#F5A623" strokeWidth="7" strokeLinejoin="round" />
          <rect x="12" y="35" width="15" height="15" rx="2" fill="#BDE4DF" />
          <rect x="52" y="35" width="15" height="27" rx="2" fill="#13A99A" />
        </g>
        <g transform="translate(345 260)">
          <path d="M0 20L34 0L68 20V50H0V20Z" fill="#E9F3EC" stroke="#123B68" strokeWidth="2" />
          <path d="M-4 21L34 -3L72 21" stroke="#13A99A" strokeWidth="6" strokeLinejoin="round" />
          <rect x="10" y="29" width="13" height="13" rx="2" fill="#D5ECEA" />
          <rect x="43" y="29" width="13" height="21" rx="2" fill="#123B68" />
        </g>
        <g fill="#F5A623" fillOpacity="0.88">
          <circle cx="270" cy="320" r="3" />
          <circle cx="282" cy="324" r="2.5" />
          <circle cx="294" cy="318" r="3" />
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

export function FooterCommunityPanorama() {
  return (
    <svg
      className="footer-panorama-svg"
      viewBox="0 0 1440 440"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="footer-sky" x1="720" y1="0" x2="720" y2="440" gradientUnits="userSpaceOnUse">
          <stop stopColor="#154774" />
          <stop offset="0.65" stopColor="#0F3B63" />
          <stop offset="1" stopColor="#0D2E50" />
        </linearGradient>
        <linearGradient id="footer-road" x1="720" y1="205" x2="720" y2="440" gradientUnits="userSpaceOnUse">
          <stop stopColor="#395A72" />
          <stop offset="1" stopColor="#1B3855" />
        </linearGradient>
        <linearGradient id="footer-fade" x1="720" y1="360" x2="720" y2="440" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0D2E50" stopOpacity="0" />
          <stop offset="1" stopColor="#0D2E50" />
        </linearGradient>
      </defs>
      <rect width="1440" height="440" fill="url(#footer-sky)" />
      <circle cx="1130" cy="94" r="44" fill="#F5A623" fillOpacity="0.92" />
      <circle cx="1130" cy="94" r="70" fill="#F5A623" fillOpacity="0.12" />

      <path d="M0 215C160 166 294 192 430 226C590 266 722 186 865 206C1032 229 1110 151 1260 183C1340 200 1390 219 1440 208V440H0V215Z" fill="#22755B" />
      <path d="M0 257C177 213 300 255 447 278C609 303 759 239 890 258C1073 285 1237 219 1440 262V440H0V257Z" fill="#159447" />
      <path d="M0 332C201 283 349 318 503 348C662 379 801 324 960 342C1132 361 1267 311 1440 343V440H0V332Z" fill="#116E3E" fillOpacity="0.78" />

      <g transform="translate(380 147)">
        <path d="M0 49L72 5L144 49V126H0V49Z" fill="#F8F4EA" stroke="#0D2E50" strokeWidth="4" />
        <path d="M-9 49L72 0L153 49" stroke="#F5A623" strokeWidth="13" strokeLinejoin="round" />
        <rect x="20" y="70" width="27" height="27" rx="3" fill="#B8E2DF" />
        <rect x="97" y="70" width="27" height="27" rx="3" fill="#B8E2DF" />
        <rect x="59" y="76" width="30" height="50" rx="3" fill="#123B68" />
        <path d="M46 35H98" stroke="#159447" strokeWidth="8" strokeLinecap="round" />
      </g>
      <g transform="translate(914 150)">
        <rect x="0" y="40" width="180" height="92" rx="7" fill="#F6FAF8" stroke="#0D2E50" strokeWidth="4" />
        <rect x="0" y="29" width="180" height="17" rx="4" fill="#13A99A" />
        <rect x="50" y="5" width="80" height="29" rx="5" fill="#123B68" />
        <path d="M84 12H96V27H84Z" fill="#FFFFFF" />
        <path d="M77 18H103V22H77Z" fill="#FFFFFF" />
        <rect x="18" y="66" width="28" height="29" rx="3" fill="#D5ECEA" />
        <rect x="134" y="66" width="28" height="29" rx="3" fill="#D5ECEA" />
        <rect x="73" y="81" width="34" height="51" rx="3" fill="#123B68" />
      </g>

      <path d="M670 227C686 282 656 317 609 358C580 383 573 410 573 440H881C865 399 836 374 801 344C754 304 746 267 754 227H670Z" fill="url(#footer-road)" />
      <path d="M711 240C720 288 692 326 658 360C632 386 627 412 628 438" stroke="#DCE6EE" strokeWidth="6" strokeDasharray="16 18" strokeLinecap="round" />
      <path d="M635 301C678 283 712 280 756 291" stroke="#F5A623" strokeOpacity="0.7" strokeWidth="4" strokeLinecap="round" />

      <g transform="translate(245 201)">
        <rect x="22" y="49" width="9" height="61" rx="4" fill="#704C38" />
        <circle cx="26" cy="39" r="29" fill="#0F6D4A" />
        <circle cx="10" cy="49" r="19" fill="#159447" />
        <circle cx="43" cy="50" r="18" fill="#13A99A" />
      </g>
      <g transform="translate(1200 220)">
        <rect x="21" y="44" width="8" height="55" rx="4" fill="#704C38" />
        <circle cx="25" cy="34" r="27" fill="#0F6D4A" />
        <circle cx="10" cy="43" r="17" fill="#159447" />
        <circle cx="41" cy="44" r="17" fill="#13A99A" />
      </g>
      <g transform="translate(1095 249)">
        <rect x="16" y="0" width="6" height="75" rx="3" fill="#0D2E50" />
        <path d="M19 3H-13" stroke="#0D2E50" strokeWidth="5" strokeLinecap="round" />
        <rect x="-20" y="-3" width="21" height="8" rx="2" fill="#13A99A" />
        <circle cx="-16" cy="10" r="6" fill="#F5A623" />
      </g>

      <g className="footer-community-people" stroke="#0D2E50" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M594 334C624 315 659 316 692 334M739 334C770 316 802 316 832 334" stroke="#F5A623" strokeWidth="8" />
        <circle cx="570" cy="307" r="14" fill="#D9A77D" />
        <path d="M546 380C546 345 555 325 570 325C585 325 594 345 594 380" fill="#13A99A" />
        <circle cx="715" cy="298" r="15" fill="#8C5D43" />
        <path d="M690 380C690 340 699 317 715 317C731 317 740 340 740 380" fill="#F5A623" />
        <circle cx="855" cy="307" r="14" fill="#B97B52" />
        <path d="M831 380C831 345 840 325 855 325C870 325 879 345 879 380" fill="#FFFFFF" />
      </g>
      <g transform="translate(894 342)">
        <path d="M0 49V16M0 27C-17 24 -22 15 -23 5C-9 5 -1 11 0 20M0 36C15 31 22 22 23 12C9 13 2 20 0 30" stroke="#0D2E50" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-9 49H9" stroke="#F5A623" strokeWidth="4" strokeLinecap="round" />
      </g>
      <rect y="366" width="1440" height="74" fill="url(#footer-fade)" />
    </svg>
  )
}

export function CommunityCategoryArtwork({ category }: { category: string }) {
  const normalized = category.toLowerCase()
  const scene = normalized.includes('water') || normalized.includes('sanitation') || normalized.includes('drainage') || normalized.includes('flood')
    ? 'water'
    : normalized.includes('school') || normalized.includes('education')
      ? 'school'
      : normalized.includes('health') || normalized.includes('medical')
        ? 'health'
        : normalized.includes('power') || normalized.includes('light')
          ? 'energy'
          : normalized.includes('youth') || normalized.includes('livelihood') || normalized.includes('relief')
            ? 'support'
            : 'road'

  return (
    <svg
      className={`category-artwork category-artwork-${scene}`}
      viewBox="0 0 560 220"
      fill="none"
      role="img"
      aria-label={`Community illustration for ${category}`}
    >
      <rect width="560" height="220" fill="#EAF3F5" />
      <circle cx="464" cy="46" r="23" fill="#F5A623" fillOpacity="0.86" />
      <path d="M0 133C104 93 177 119 273 132C373 145 452 94 560 121V220H0V133Z" fill="#A9D6C7" />
      <path d="M0 166C105 137 196 161 292 171C396 182 475 144 560 164V220H0V166Z" fill="#159447" />

      {scene === 'road' && (
        <g>
          <path d="M239 123C257 154 235 173 206 220H379C357 179 335 151 338 122H239Z" fill="#123B68" />
          <path d="M291 134C301 160 283 187 282 216" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="10 10" strokeLinecap="round" />
          <path d="M88 115L137 84L186 115V151H88V115Z" fill="#F7F1E5" stroke="#123B68" strokeWidth="3" />
          <path d="M80 116L137 78L194 116" stroke="#F5A623" strokeWidth="8" strokeLinejoin="round" />
          <rect x="126" y="124" width="23" height="27" fill="#13A99A" />
        </g>
      )}
      {scene === 'water' && (
        <g>
          <path d="M110 175C154 142 201 189 246 160C288 134 319 159 358 143C407 123 451 160 493 132" stroke="#123B68" strokeWidth="12" strokeLinecap="round" />
          <path d="M110 175C154 142 201 189 246 160C288 134 319 159 358 143C407 123 451 160 493 132" stroke="#D8F4F2" strokeWidth="4" strokeLinecap="round" />
          <rect x="207" y="63" width="104" height="88" rx="18" fill="#FFFFFF" stroke="#123B68" strokeWidth="4" />
          <path d="M207 89H311" stroke="#13A99A" strokeWidth="12" />
          <path d="M225 63V50C225 39 234 30 245 30H273C284 30 293 39 293 50V63" stroke="#123B68" strokeWidth="7" />
          <path d="M236 112C246 101 256 124 266 112C276 100 286 123 296 112" stroke="#13A99A" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {scene === 'school' && (
        <g>
          <rect x="151" y="77" width="258" height="94" rx="5" fill="#FFFFFF" stroke="#123B68" strokeWidth="4" />
          <path d="M133 80L280 28L427 80H133Z" fill="#123B68" />
          <path d="M241 48H319" stroke="#F5A623" strokeWidth="9" strokeLinecap="round" />
          <rect x="177" y="101" width="39" height="34" rx="3" fill="#BDE5E0" stroke="#13A99A" strokeWidth="3" />
          <rect x="344" y="101" width="39" height="34" rx="3" fill="#BDE5E0" stroke="#13A99A" strokeWidth="3" />
          <rect x="254" y="111" width="52" height="60" rx="4" fill="#13A99A" />
        </g>
      )}
      {scene === 'health' && (
        <g>
          <rect x="152" y="77" width="256" height="94" rx="6" fill="#FFFFFF" stroke="#123B68" strokeWidth="4" />
          <rect x="152" y="66" width="256" height="19" rx="5" fill="#13A99A" />
          <rect x="233" y="32" width="94" height="39" rx="6" fill="#123B68" />
          <path d="M273 41H287V61H273Z" fill="#FFFFFF" />
          <path d="M265 49H295V55H265Z" fill="#FFFFFF" />
          <rect x="180" y="109" width="40" height="37" rx="3" fill="#D8EEEB" />
          <rect x="340" y="109" width="40" height="37" rx="3" fill="#D8EEEB" />
          <rect x="258" y="119" width="44" height="52" rx="4" fill="#123B68" />
        </g>
      )}
      {scene === 'energy' && (
        <g>
          <path d="M135 128H425" stroke="#123B68" strokeWidth="11" strokeLinecap="round" />
          <path d="M229 60V153" stroke="#123B68" strokeWidth="7" strokeLinecap="round" />
          <path d="M229 62H304" stroke="#123B68" strokeWidth="7" strokeLinecap="round" />
          <path d="M302 61L321 78" stroke="#123B68" strokeWidth="6" strokeLinecap="round" />
          <path d="M300 75L320 91" stroke="#F5A623" strokeWidth="8" strokeLinecap="round" />
          <path d="M348 67L365 84M380 56V81M414 67L397 84" stroke="#F5A623" strokeWidth="5" strokeLinecap="round" />
          <rect x="118" y="135" width="88" height="48" rx="4" fill="#FFFFFF" stroke="#123B68" strokeWidth="3" />
          <rect x="136" y="151" width="18" height="18" fill="#BDE5E0" />
          <rect x="169" y="151" width="18" height="32" fill="#13A99A" />
        </g>
      )}
      {scene === 'support' && (
        <g>
          <rect x="207" y="89" width="146" height="87" rx="12" fill="#123B68" />
          <rect x="207" y="78" width="146" height="22" rx="7" fill="#F5A623" />
          <path d="M269 111H291V133H313V155H291V177H269V155H247V133H269V111Z" fill="#FFFFFF" />
          <circle cx="170" cy="101" r="16" fill="#9A6648" />
          <path d="M145 174C145 136 153 121 170 121C187 121 195 136 195 174" fill="#13A99A" />
          <circle cx="390" cy="101" r="16" fill="#D0A07A" />
          <path d="M365 174C365 136 373 121 390 121C407 121 415 136 415 174" fill="#159447" />
        </g>
      )}
    </svg>
  )
}

export function OrganisationIdentityMark({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase() || 'JJ'

  return (
    <span className="organisation-identity-mark" aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none">
        <path d="M24 4L43 15V33L24 44L5 33V15L24 4Z" fill="#DDF1EC" />
        <path d="M8 32L24 22L40 32" stroke="#13A99A" strokeWidth="2" />
        <path d="M12 30V20L24 13L36 20V30" stroke="#123B68" strokeWidth="2" />
        <path d="M20 30V23H28V30" fill="#F5A623" />
      </svg>
      <span>{initials}</span>
    </span>
  )
}

export function CommunityImpactIllustration() {
  return (
    <svg
      className="impact-community-artwork"
      viewBox="0 0 560 350"
      fill="none"
      role="img"
      aria-label="Illustration of community improvements, public facilities and measurable progress"
    >
      <rect width="560" height="350" rx="24" fill="#EAF3F5" />
      <circle cx="448" cy="76" r="34" fill="#F5A623" fillOpacity="0.9" />
      <path d="M0 216C105 176 184 208 282 218C381 229 469 181 560 204V350H0V216Z" fill="#B8DED1" />
      <path d="M0 260C126 221 203 255 306 266C409 278 480 238 560 259V350H0V260Z" fill="#159447" />
      <path d="M228 202C249 252 224 279 192 350H390C368 283 334 246 347 202H228Z" fill="#123B68" />
      <path d="M285 211C296 257 266 302 263 344" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="13 13" strokeLinecap="round" />
      <g transform="translate(64 113)">
        <rect x="0" y="34" width="126" height="74" rx="5" fill="#FFFFFF" stroke="#123B68" strokeWidth="3" />
        <path d="M-8 36L63 4L134 36" fill="#123B68" />
        <rect x="16" y="55" width="24" height="23" fill="#BDE5E0" />
        <rect x="85" y="55" width="24" height="23" fill="#BDE5E0" />
        <rect x="52" y="66" width="22" height="42" fill="#13A99A" />
      </g>
      <g transform="translate(390 135)">
        <rect x="0" y="25" width="110" height="66" rx="5" fill="#FFFFFF" stroke="#123B68" strokeWidth="3" />
        <rect x="0" y="17" width="110" height="12" rx="3" fill="#13A99A" />
        <rect x="31" y="0" width="48" height="19" rx="4" fill="#123B68" />
        <path d="M51 4H59V14H51Z" fill="#FFFFFF" />
        <path d="M47 8H63V11H47Z" fill="#FFFFFF" />
      </g>
      <g transform="translate(216 102)">
        <rect x="0" y="0" width="111" height="83" rx="12" fill="#FFFFFF" stroke="#C9DDE2" strokeWidth="2" />
        <path d="M20 62V48H39V62M47 62V35H66V62M75 62V20H94V62" fill="#13A99A" />
        <path d="M19 69H94" stroke="#123B68" strokeWidth="3" strokeLinecap="round" />
        <path d="M24 30L53 20L80 25L93 12" stroke="#F5A623" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="93" cy="12" r="4" fill="#F5A623" />
      </g>
      <g stroke="#123B68" strokeWidth="2.5" strokeLinecap="round">
        <circle cx="173" cy="246" r="12" fill="#D4A27B" />
        <path d="M155 292C155 268 162 258 173 258C184 258 191 268 191 292" fill="#F5A623" />
        <circle cx="408" cy="244" r="12" fill="#9A6648" />
        <path d="M390 291C390 267 397 256 408 256C419 256 426 267 426 291" fill="#FFFFFF" />
      </g>
    </svg>
  )
}
