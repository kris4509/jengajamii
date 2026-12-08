import type { ReactNode } from 'react'
import heroCommunityImg from '../assets/brand/hero-community.webp'
import infrastructureSceneImg from '../assets/community/infrastructure-road.webp'
import communityAidSceneImg from '../assets/community/community-aid.webp'
import communityExploreImg from '../assets/community/community-explore.webp'
import communityImpactImg from '../assets/community/community-impact.webp'
import footerCommunityImg from '../assets/community/footer-community.webp'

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
      <div className="hero-photo-frame">
        <img
          src={heroCommunityImg}
          alt="Kenyan community members looking toward a paved road, school, and hospital"
          className="hero-photo-img"
        />
      </div>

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
    <div className="module-photo-card module-photo-infra">
      <img
        src={infrastructureSceneImg}
        alt="Community roadworks and a road being repaired"
        className="module-photo-img"
        loading="lazy"
      />
      <div className="module-photo-caption">
        <span className="hero-badge-dot teal" aria-hidden="true"></span>
        <span>Ward &amp; GPS verified public reporting</span>
      </div>
    </div>
  )
}

export function CommunityAidIllustration() {
  return (
    <div className="module-photo-card module-photo-aid">
      <img
        src={communityAidSceneImg}
        alt="Community members united around local health and neighbourhood support"
        className="module-photo-img"
        loading="lazy"
      />
      <div className="module-photo-caption">
        <span className="hero-badge-dot green" aria-hidden="true"></span>
        <span>Administrator-verified community campaigns</span>
      </div>
    </div>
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

export function CommunityCategoryPhoto({ category }: { category: string }) {
  const normalized = category.toLowerCase()
  const photo = normalized.includes('school') || normalized.includes('education')
    ? communityImpactImg
    : normalized.includes('health') || normalized.includes('medical')
      ? heroCommunityImg
      : normalized.includes('water') || normalized.includes('sanitation') || normalized.includes('drainage') || normalized.includes('flood') || normalized.includes('road') || normalized.includes('power') || normalized.includes('light')
        ? infrastructureSceneImg
        : normalized.includes('youth') || normalized.includes('livelihood') || normalized.includes('relief') || normalized.includes('community') || normalized.includes('support')
          ? communityAidSceneImg
          : communityExploreImg

  return (
    <div className="category-photo" role="img" aria-label={`AI-generated community image illustrating ${category}`}>
      <img src={photo} alt="" loading="lazy" />
      <span>{category}</span>
    </div>
  )
}

export function CommunityExploreArtwork() {
  return (
    <div className="module-photo-card module-photo-explore">
      <img
        src={communityExploreImg}
        alt="AI-generated view of Nairobi's growing urban neighbourhoods"
        className="module-photo-img"
        loading="lazy"
      />
      <div className="module-photo-caption">
        <span className="hero-badge-dot teal" aria-hidden="true"></span>
        <span>Community action across Kenya</span>
      </div>
    </div>
  )
}

export function FooterCommunityPanorama() {
  return <img className="footer-panorama-img" src={footerCommunityImg} alt="" aria-hidden="true" />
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
    <div className="module-photo-card module-photo-impact impact-community-artwork">
      <img
        src={communityImpactImg}
        alt="AI-generated depiction of students learning together in a classroom"
        className="module-photo-img"
        loading="lazy"
      />
      <div className="module-photo-caption">
        <span className="hero-badge-dot green" aria-hidden="true"></span>
        <span>Measurable, community-verified impact</span>
      </div>
    </div>
  )
}
