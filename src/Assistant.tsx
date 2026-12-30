import { useLanguage } from './Language'
import { levelLabel } from './i18n'
import { useState, useEffect, useRef } from 'react'
import {
  RefreshCw,
  Scan,
  Sparkles,
  X,
  ChevronDown,
  ListPlus,
  CheckCheck,
  PenLine,
  BookOpen,
  LibraryBig,
  TriangleRight,
  WandSparkles,
  ArrowRight,
} from 'lucide-react'
import { localQuestion, askAI, type Level, type Draft, type Connection } from './questions'
import { Modal, nameOf } from './Dialogs'
import type { Sheet } from './lesson'

type Props = {
  hidden: boolean
  page: Sheet
  connection?: Connection
  configure: () => void
  image?: string
  crop: () => void
  clear: () => void
  review: (q: Draft) => void
  close: () => void
  direction: 'ai' | 'local'
  switchMode: (mode: 'ai' | 'local') => void
}
export default function Assistant({
  hidden,
  page,
  connection,
  configure,
  image,
  crop,
  clear,
  review,
  close,
  direction,
  switchMode,
}: Props) {
  const { locale, t } = useLanguage()
  const [level, levelSet] = useState<Level>('基础')
  const [index, next] = useState(0)
  const [aiDraft, show] = useState<Draft>()
  const [prompt, write] = useState('')
  const [busy, wait] = useState(false)
  const [error, warn] = useState('')
  const [confirm, preview] = useState(false)
  const [solution, solve] = useState(false)
  const active = useRef<AbortController | null>(null)
  const proof = page.kind === 'proof',
    ai = direction === 'ai'
  const draft = ai ? aiDraft : proof ? localQuestion(page.a, page.b, level, index, locale) : undefined
  const context = image
    ? ''
    : proof
      ? t.proofContext.replace('{a}', String(page.a)).replace('{b}', String(page.b))
      : page.title + '\n' + page.body
  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    show(undefined)
    solve(false)
    warn('')
    preview(false)
    active.current?.abort()
  }, [page.body, page.title, page.a, page.b, image, connection, locale])
  const manual: Draft = { title: t.exercise, question: '', answer: '', explanation: '', level }
  async function generate() {
    if (!connection || busy) return
    preview(false)
    wait(true)
    warn('')
    const ctrl = new AbortController()
    active.current = ctrl
    try {
      const q = await askAI(
        connection,
        { context, level, instruction: prompt.trim(), image },
        ctrl.signal,
        locale,
      )
      if (!ctrl.signal.aborted) {
        show(q)
        solve(false)
      }
    } catch (e) {
      if (!ctrl.signal.aborted) warn(e instanceof Error ? e.message : t.failed)
    } finally {
      wait(false)
    }
  }
  return (
    <aside className="assistant" hidden={hidden}>
      <div className="sideHead">
        <div>
          <Sparkles />
          {t.assistant}
        </div>
        <button className="icon" title={t.collapseAssistant} onClick={close}>
          <X />
        </button>
      </div>
      <div className="assistScroll">
        <div className="switcher">
          {(['local', 'ai'] as const).map((k) => (
            <button
              key={k}
              disabled={busy}
              aria-pressed={direction === k}
              onClick={() => {
                switchMode(k)
                solve(false)
                warn('')
              }}
            >
              {k === 'ai' ? (
                <>
                  <WandSparkles />
                  {t.ai}
                </>
              ) : (
                <>
                  <LibraryBig />
                  {t.local}
                </>
              )}
            </button>
          ))}
        </div>
        <div className="eyeline">{t.material}</div>
        {ai && image ? (
          <div className="cropThumb">
            <img src={image} alt={t.selected} />
            <button className="icon" title={t.clearSelection} onClick={clear}>
              <X />
            </button>
          </div>
        ) : (
          <div className="material">
            {proof ? <TriangleRight /> : <BookOpen />}
            <span>{page.title}</span>
            {proof && (
              <b>
                <em>a = {page.a}</em> <em>b = {page.b}</em>
              </b>
            )}
          </div>
        )}
        {ai && (
          <button className="scan" disabled={busy} onClick={crop}>
            <Scan />
            {image ? t.reselect : t.selectArea}
          </button>
        )}
        {(ai || proof) && (
          <>
            <div className="eyeline">{t.difficulty}</div>
            <div className="levels">
              {(['基础', '变式', '挑战'] as Level[]).map((l, i) => (
                <button
                  key={l}
                  disabled={busy}
                  aria-pressed={level === l}
                  onClick={() => {
                    levelSet(l)
                    next(0)
                    show(undefined)
                    solve(false)
                  }}
                >
                  <span className="difficultyBars" aria-hidden="true" data-level={i}>
                    <i />
                    <i />
                    <i />
                  </span>
                  {levelLabel(l, locale)}
                </button>
              ))}
            </div>
          </>
        )}
        {ai && (
          <>
            <label className="eyeline" htmlFor="instruction">
              {t.instructions}
            </label>
            <textarea
              id="instruction"
              rows={3}
              disabled={busy}
              maxLength={1400}
              value={prompt}
              onChange={(e) => write(e.target.value)}
              placeholder={t.example}
            />
            {connection ? (
              <button className="providerLink" onClick={configure}>
                {nameOf(connection, locale)} · {connection.model}
              </button>
            ) : (
              <p className="hint">{t.modelHint}</p>
            )}
            {busy ? (
              <button className="outline full" onClick={() => active.current?.abort()}>
                {t.generating}
              </button>
            ) : (
              <button
                className="primary full"
                onClick={() => (connection ? preview(true) : configure())}
              >
                <Sparkles />
                {connection ? t.previewRequest : t.api}
              </button>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </>
        )}
        {draft ? (
          <div className="draftWrap">
            <div className="row split draftTitle">
              <span>{t.preview}</span>
              {!ai && (
                <button
                  onClick={() => {
                    next((index + 1) % 5)
                    solve(false)
                  }}
                >
                  <RefreshCw />
                  {t.another}
                </button>
              )}
            </div>
            <section className="question">
              <h3>{draft.title}</h3>
              <p>{draft.question}</p>
              <button className="answer" aria-expanded={solution} onClick={() => solve(!solution)}>
                {solution ? t.collapseAnswer : t.viewAnswer}
                <ChevronDown />
              </button>
              {solution && (
                <div className="solution">
                  <b>{draft.answer}</b>
                  <p>{draft.explanation}</p>
                </div>
              )}
            </section>
            <button className="primary full" onClick={() => review(draft)}>
              <ListPlus />
              {t.reviewAdd}
            </button>
            <div className="privacy">
              <CheckCheck />
              {t.hiddenAnswers}
            </div>
          </div>
        ) : (
          !ai && (
            <div className="secondaryHelp">
              {t.localHint}
              <button className="outline full" onClick={() => switchMode('ai')}>
                {t.fromPage}
                <ArrowRight />
              </button>
            </div>
          )
        )}
        <button className="manual" onClick={() => review(manual)}>
          <PenLine />
          {t.writeQuestion}
        </button>
      </div>
      {confirm && connection && (
        <Modal title={t.confirmSend} close={() => preview(false)}>
          <p>
            {t.requestNotice.split('{base}')[0]}
            <strong>{connection.base}</strong>
            {t.requestNotice.split('{base}')[1].replace('{model}', () => connection.model)}
          </p>
          {image ? (
            <>
              <img className="previewCrop" src={image} alt={t.sentImage} />
              <p>{t.imageOnly}</p>
            </>
          ) : (
            <p className="context">{context}</p>
          )}
          <p className="context">
            {levelLabel(level, locale)} · {prompt || t.defaultPrompt}
          </p>
          <footer>
            <button className="outline" onClick={() => preview(false)}>
              {t.back}
            </button>
            <button onClick={generate} className="primary">
              {t.send}
            </button>
          </footer>
        </Modal>
      )}
    </aside>
  )
}
