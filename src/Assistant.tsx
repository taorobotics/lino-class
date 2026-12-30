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
  const draft = ai ? aiDraft : proof ? localQuestion(page.a, page.b, level, index) : undefined
  const context = image
    ? ''
    : proof
      ? '勾股定理。直角三角形的两条直角边长分别为 ' + page.a + ' 和 ' + page.b + '。'
      : page.title + '\n' + page.body
  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    show(undefined)
    solve(false)
    warn('')
    preview(false)
    active.current?.abort()
  }, [page.body, page.title, page.a, page.b, image, connection])
  const manual: Draft = { title: '随堂练习', question: '', answer: '', explanation: '', level }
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
      )
      if (!ctrl.signal.aborted) {
        show(q)
        solve(false)
      }
    } catch (e) {
      if (!ctrl.signal.aborted) warn(e instanceof Error ? e.message : '出题失败，请重试。')
    } finally {
      wait(false)
    }
  }
  return (
    <aside className="assistant" hidden={hidden}>
      <div className="sideHead">
        <div>
          <Sparkles />
          出题助手
        </div>
        <button className="icon" title="收起出题助手" onClick={close}>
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
                  AI 出题
                </>
              ) : (
                '本地练习'
              )}
            </button>
          ))}
        </div>
        <div className="eyeline">出题素材</div>
        {ai && image ? (
          <div className="cropThumb">
            <img src={image} alt="选中的板书区域" />
            <button className="icon" title="移除选区" onClick={clear}>
              <X />
            </button>
          </div>
        ) : (
          <div className="material">
            <BookOpen />
            <span>{page.title}</span>
            {proof && (
              <b>
                a = {page.a}　b = {page.b}
              </b>
            )}
          </div>
        )}
        {ai && (
          <button className="scan" disabled={busy} onClick={crop}>
            <Scan />
            {image ? '重新框选' : '框选板书或截图'}
          </button>
        )}
        {(ai || proof) && (
          <>
            <div className="eyeline">题目难度</div>
            <div className="levels">
              {(['基础', '变式', '挑战'] as Level[]).map((l) => (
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
                  {l}
                </button>
              ))}
            </div>
          </>
        )}
        {ai && (
          <>
            <label className="eyeline" htmlFor="instruction">
              出题要求
            </label>
            <textarea
              id="instruction"
              rows={3}
              disabled={busy}
              maxLength={1400}
              value={prompt}
              onChange={(e) => write(e.target.value)}
              placeholder="例如，换成操场测距的情境，保留相同的知识点。"
            />
            {connection ? (
              <button className="providerLink" onClick={configure}>
                {nameOf(connection)} · {connection.model}
              </button>
            ) : (
              <p className="hint">连接你自己的模型。推荐 LinoRoute，也可选其他兼容服务。</p>
            )}
            {busy ? (
              <button className="outline full" onClick={() => active.current?.abort()}>
                正在出题 · 取消
              </button>
            ) : (
              <button className="primary full" onClick={() => (connection ? preview(true) : configure)}>
                <Sparkles />
                {connection ? '预览发送内容' : '接入自己的 API'}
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
              <span>题卡预览</span>
              {!ai && (
                <button
                  onClick={() => {
                    next((index + 1) % 5)
                    solve(false)
                  }}
                >
                  <RefreshCw />
                  换一题
                </button>
              )}
            </div>
            <section className="question">
              <h3>{draft.title}</h3>
              <p>{draft.question}</p>
              <button className="answer" aria-expanded={solution} onClick={() => solve(!solution)}>
                {solution ? '收起答案' : '查看答案与解析'}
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
              核对并加入课堂
            </button>
            <div className="privacy">
              <CheckCheck />
              授课时默认隐藏答案
            </div>
          </div>
        ) : (
          !ai && (
            <div className="secondaryHelp">
              本地题库配合勾股模型使用。选择互动探究页可继续出题，也可以根据这页内容生成一道新题。
              <button className="outline full" onClick={() => switchMode('ai')}>
                根据本页 AI 出题
                <ArrowRight />
              </button>
            </div>
          )
        )}
        <button className="manual" onClick={() => review(manual)}>
          <PenLine />
          自己写一道题
        </button>
      </div>
      {confirm && connection && (
        <Modal title="确认发送内容" close={() => preview(false)}>
          <p>
            将以下素材和出题要求发送到 <strong>{connection.base}</strong>，模型为 {connection.model}
            。请先移除姓名等个人信息，服务商可能计费。
          </p>
          {image ? (
            <>
              <img className="previewCrop" src={image} alt="即将发送的板书区域" />
              <p>本次只附选区图片，请使用支持图片的模型。</p>
            </>
          ) : (
            <p className="context">{context}</p>
          )}
          <p className="context">
            {level}题　{prompt || '根据素材生成一道练习。'}
          </p>
          <footer>
            <button className="outline" onClick={() => preview(false)}>
              返回
            </button>
            <button onClick={generate} className="primary">
              发送并出题
            </button>
          </footer>
        </Modal>
      )}
    </aside>
  )
}
