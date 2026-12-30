import { ChevronRight } from 'lucide-react'
import { useLanguage } from './Language'

// Use the same localized sponsor illustrations as the repository, served from this site.
const banners = import.meta.glob<string>('../.github/readme/*/linoroute-*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
})
export const repo = 'https://github.com/taorobotics/lino-class'

export function ProjectLinks() {
  const { locale, t } = useLanguage()
  return (
    <nav className="projectLinks" aria-label={t.projects}>
      <a
        href={'https://quizwink.com/?lang=' + locale}
        aria-label={t.toolbox}
        title={t.toolbox}
        target="_blank"
        rel="noopener noreferrer"
      >
        <img src="./quizwink.svg" width="21" height="21" alt="" />
        <span>{t.toolbox}</span>
      </a>
      <a href={repo} aria-label={t.source} title={t.source} target="_blank" rel="noopener noreferrer">
        <img src="./github.svg" width="19" height="19" alt="" />
        <span>{t.code}</span>
      </a>
    </nav>
  )
}

export function SponsorButton({ open }: { open: () => void }) {
  const { t } = useLanguage()
  return (
    <button type="button" className="sponsorButton" onClick={open} aria-haspopup="dialog">
      <span>
        <small>{t.sponsors}</small>
        <strong>LinoRoute</strong>
      </span>
      <svg width="74" height="60" viewBox="0 0 84 66" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="lrTop" x1=".3" x2=".6" y2=".95">
            <stop stopColor="#50ceff" />
            <stop offset=".5" stopColor="#247eff" />
            <stop offset="1" stopColor="#2348ed" />
          </linearGradient>
          <linearGradient id="lrEdge">
            <stop stopColor="#6998fb" />
            <stop offset=".48" stopColor="#204ae6" />
            <stop offset="1" stopColor="#1232bd" />
          </linearGradient>
          <path id="lrChip" d="M9 22Q4 19 9 16L36 3Q42 0 48 3L75 16Q80 19 75 22L48 35Q42 38 36 35Z" />
          <g id="lrLayer">
            <path fill="url(#lrEdge)" d="M6.5 19h71v5q0 2-3 4L48 41q-6 3-12 0L9 28q-2.5-1-2.5-4Z" />
            <use href="#lrChip" stroke="#ecf9ff" strokeWidth="1.4" />
          </g>
        </defs>
        <use href="#lrLayer" y="20" fill="#92b9ff" />
        <use href="#lrLayer" y="11" fill="#e1f7ff" />
        <use href="#lrLayer" y="1" fill="url(#lrTop)" />
        <path
          d="m33 15-10 5 10 5m18-10 10 5-10 5m-5-12-8 14"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <ChevronRight />
    </button>
  )
}

export function SponsorPanel() {
  const { locale, t } = useLanguage()
  const lang = locale === 'zh-CN' ? 'zh' : locale
  const offers = [
    ['api', 'https://linoroute.com/', t.gateway],
    ['shop', 'https://shop.linoroute.com/', t.membership],
  ]
  return (
    <section className="sponsorPanel">
      <p>{t.sponsorInfo}</p>
      <div className="sponsorBanners">
        {offers.map(([id, href, title]) => (
          <a key={lang + id} href={href} target="_blank" rel="sponsored noopener noreferrer">
            <img
              width="528"
              height="246"
              src={banners['../.github/readme/' + lang + '/linoroute-' + id + '.svg']}
              alt=""
              onLoad={e => e.currentTarget.classList.add('ready')}
            />
            <span>LinoRoute · {title}</span>
          </a>
        ))}
      </div>
      <p>{t.serviceDifference}</p>
    </section>
  )
}
