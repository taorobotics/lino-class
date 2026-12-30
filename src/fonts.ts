import type { Locale } from './i18n.ts'

// SVG images and print frames do not inherit the parent document's fonts.
const regions = {
  'zh-CN': { code: 'SC', fallback: '"PingFang SC", "Microsoft YaHei"' },
  'zh-Hant': { code: 'TC', fallback: '"PingFang TC", "Microsoft JhengHei"' },
  ja: { code: 'JP', fallback: '"Hiragino Sans", "Yu Gothic UI", Meiryo' },
}

function region(locale: Locale) {
  return regions[locale === 'en' ? 'zh-CN' : locale]
}

export function fontStack(locale: Locale) {
  const { code, fallback } = region(locale)
  return 'Manrope, "Noto Sans ' + code + '", ' + fallback + ', sans-serif'
}

function faces(locale: Locale) {
  const { code } = region(locale)
  return [
    { name: 'Manrope', weight: '200 800', url: './fonts/manrope.woff2' },
    {
      name: 'Noto Sans ' + code,
      weight: '100 900',
      url: './fonts/noto-' + code.toLowerCase() + '.woff2',
    },
  ]
}

function rule(face: ReturnType<typeof faces>[number], url = face.url) {
  return `@font-face{font-family:"${face.name}";font-weight:${face.weight};src:url("${url}") format("woff2");font-display:swap}`
}

export function worksheetFonts(locale: Locale) {
  return faces(locale)
    .map((face) => rule(face))
    .join('\n')
}

async function asDataUrl(url: string) {
  const response = await fetch(url, { credentials: 'same-origin', redirect: 'error' })
  if (!response.ok) throw Error('Missing font')
  const blob = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

// Cache only local font data. A missing face must not prevent a drawing export.
const embedded = new Map<string, Promise<string>>()
export async function embedBoardFonts(svg: SVGSVGElement, locale: Locale) {
  const used = faces(locale).filter(
    (face) => face.name === 'Manrope' || /[^\x00-\xff]/.test(svg.textContent || ''),
  )
  const css = await Promise.all(
    used.map((face) => {
      let loading = embedded.get(face.url)
      if (!loading) {
        loading = asDataUrl(face.url)
          .then(async (url) => {
            // SVG images can decode before a first-use font finishes decoding.
            await new FontFace(face.name, `url("${url}")`, { weight: face.weight }).load()
            return rule(face, url)
          })
          .catch(() => {
            embedded.delete(face.url)
            return ''
          })
        embedded.set(face.url, loading)
      }
      return loading
    }),
  )
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = css.join('\n')
  svg.prepend(style)
}
