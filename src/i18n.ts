export const languages = {
  'zh-CN': '简体中文',
  'zh-Hant': '繁體中文',
  en: 'English',
  ja: '日本語',
} as const

export type Locale = keyof typeof languages

export function tr<T>(locale: Locale, zh: T, hant: T, en: T, ja: T): T {
  return locale === 'zh-Hant' ? hant : locale === 'en' ? en : locale === 'ja' ? ja : zh
}

export function levelLabel(level: string, locale: Locale): string {
  switch (level) {
    case '基础':
      return tr(locale, level, '基礎', 'Basic', '基礎')
    case '变式':
      return tr(locale, level, '變式', 'Variation', '応用')
    case '挑战':
      return tr(locale, level, '挑戰', 'Challenge', '発展')
    default:
      return level
  }
}

export function parseLocale(value: string | null | undefined): Locale | undefined {
  const tag = value?.trim().toLowerCase().replaceAll('_', '-')
  if (!tag) return
  if (/^zh-(hant|tw|hk|mo)(-|$)/.test(tag)) return 'zh-Hant'
  if (/^zh(-|$)/.test(tag)) return 'zh-CN'
  if (/^en(-|$)/.test(tag)) return 'en'
  if (/^ja(-|$)/.test(tag)) return 'ja'
}
