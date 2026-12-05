import { createContext, useContext } from 'react'

export type SiteLanguage = 'en' | 'sw'

export const TRANSLATIONS = {
  en: {
    'nav.infrastructure': 'Infrastructure Watch',
    'nav.aid': 'Community Aid',
    'nav.explore': 'Explore',
    'nav.impact': 'Impact',
    'nav.assistant': 'Assistant',
    'nav.myAccount': 'My account',
    'nav.signIn': 'Sign in',
    'hero.eyebrow': 'REPORT. SUPPORT. BUILD.',
    'hero.title': 'Community action for stronger communities.',
    'hero.lead':
      'Report local infrastructure concerns, support verified community initiatives, and help turn shared neighbourhood needs into visible, accountable progress.',
    'hero.ctaReport': 'Report an Issue',
    'hero.ctaSupport': 'Support a Community',
    'pillars.eyebrow': 'HOW JENGAJAMII WORKS',
    'pillars.heading': 'Report. Support. Build.',
    'callout.eyebrow': 'YOUR COMMUNITY. YOUR VOICE. YOUR IMPACT.',
    'callout.title': 'Local concerns deserve clear action and public accountability.',
    'callout.join': 'Join JengaJamii',
    'callout.assistant': 'Try AI Assistant',
    'footer.tagline': 'Building stronger communities together.',
  },
  sw: {
    'nav.infrastructure': 'Miundombinu',
    'nav.aid': 'Msaada wa Jamii',
    'nav.explore': 'Gundua',
    'nav.impact': 'Matokeo',
    'nav.assistant': 'Msaidizi',
    'nav.myAccount': 'Akaunti yangu',
    'nav.signIn': 'Ingia',
    'hero.eyebrow': 'RIPOTI. SAIDIA. JENGA.',
    'hero.title': 'Hatua za jamii kwa maendeleo imara.',
    'hero.lead':
      'Ripoti changamoto za miundombinu, saidia miradi ya mashirika yaliyothibitishwa, na ugeuze mahitaji ya mtaa kuwa maendeleo yanayoonekana.',
    'hero.ctaReport': 'Ripoti Tatizo',
    'hero.ctaSupport': 'Saidia Jamii',
    'pillars.eyebrow': 'JINSI JENGAJAMII INAVYOFANYA KAZI',
    'pillars.heading': 'Ripoti. Saidia. Jenga.',
    'callout.eyebrow': 'JAMII YAKO. SAUTI YAKO. MCHANGO WAKO.',
    'callout.title': 'Masuala ya mtaa yanastahili hatua za wazi na uwajibikaji.',
    'callout.join': 'Jiunge na JengaJamii',
    'callout.assistant': 'Tumia Msaidizi wa AI',
    'footer.tagline': 'Tujenge jamii imara pamoja.',
  },
} as const

export type TranslationKey = keyof typeof TRANSLATIONS.en

export interface LanguageContextValue {
  lang: SiteLanguage
  setLang: (lang: SiteLanguage) => void
  t: (key: TranslationKey) => string
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return ctx
}
