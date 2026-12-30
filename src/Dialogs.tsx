import { useLanguage } from './Language'
import { messages } from './messages'
import type { Locale } from './i18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Eye, EyeOff, ShieldCheck, X } from 'lucide-react'
import { connectionError, type Connection, type Draft } from './questions'
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const { t } = useLanguage()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.currentTarget === e.target) close()
      }}
    >
      <div className="modal">
        <div className="row split">
          <h2>{title}</h2>
          <button className="icon" type="button" title={t.close} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

const providerList = (t: (typeof messages)[Locale]) => [
  ['LinoRoute', 'https://linoroute.com/v1', 'deepseek-v4.1-flash', 'https://linoroute.com/'],
  ['DeepSeek', 'https://api.deepseek.com', 'deepseek-flash', 'https://platform.deepseek.com/api_keys'],
  ['OpenAI', 'https://api.openai.com/v1', 'gpt-4.1-mini', 'https://platform.openai.com/api-keys'],
  [
    'Gemini',
    'https://generativelanguage.googleapis.com/v1beta/openai',
    'gemini-3.1-flash-lite',
    'https://aistudio.google.com/apikey',
  ],
  [
    t.aliyun,
    'https://dashscope.aliyuncs.com/compatible-mode/v1',
    'qwen-plus',
    'https://bailian.console.aliyun.com/',
  ],
  [
    t.silicon,
    'https://api.siliconflow.cn/v1',
    'deepseek-ai/DeepSeek-V4-Flash',
    'https://cloud.siliconflow.cn/account/ak',
  ],
  [
    'OpenRouter',
    'https://openrouter.ai/api/v1',
    'openai/gpt-4.1-mini',
    'https://openrouter.ai/settings/keys',
  ],
  [t.customCompatible, '', '', ''],
]
export const nameOf = (c: Connection, locale: Locale) =>
  providerList(messages[locale]).find((v) => v[1] === c.base)?.[0] || messages[locale].custom
export function ApiModal({
  current,
  close,
  apply,
}: {
  current?: Connection
  close: () => void
  apply: (c?: Connection) => void
}) {
  const { locale, t } = useLanguage()
  const providers = providerList(t)
  const [id, select] = useState(current ? providers.findIndex((v) => v[1] === current.base) : 0)
  const [base, change] = useState(current?.base || providers[0][1])
  const [model, set] = useState(current?.model || providers[0][2])
  const [key, write] = useState(current?.key || '')
  const [error, setError] = useState('')
  const [visible, toggle] = useState(false)
  const selected = id === -1 ? providers.length - 1 : id
  const [name, , , link] = providers[selected]
  function clear() {
    write('')
    setError('')
    toggle(false)
  }
  return (
    <Modal title={t.api} close={close}>
      <p>{t.apiHint}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const c = { base: base.trim().replace(/\/+$/, ''), model: model.trim(), key: key.trim() }
          const hint = connectionError(c, locale)
          if (hint) return setError(hint)
          if (c.base.includes(c.key) || c.model.includes(c.key) || /^sk-/i.test(c.model))
            return setError(t.onlyKey)
          apply(c)
        }}
      >
        <label>
          {t.provider}
          <select
            id="provider"
            value={selected}
            onChange={(e) => {
              const n = +e.target.value
              select(n)
              change(providers[n][1])
              set(providers[n][2])
              clear()
            }}
          >
            {providers.map(([v], i) => (
              <option key={v} value={i}>
                {i === 0 ? v + '  ·  ' + t.recommended : v}
              </option>
            ))}
          </select>
        </label>
        {selected === 0 && <p className="routeInfo">{t.routeInfo}</p>}
        {!link && (
          <label>
            Base URL
            <input
              required
              id="base"
              value={base}
              onChange={(e) => {
                change(e.target.value)
                clear()
              }}
              autoComplete="off"
              placeholder="https://api.example.com/v1"
            />
          </label>
        )}
        <div className="row split">
          <label htmlFor="key">API Key</label>
          {link && (
            <a href={link} rel="noreferrer" target="_blank">
              {t.visit.replace('{name}', () => name)}
              <ArrowRight />
            </a>
          )}
        </div>
        <div className="keyRow">
          <input
            id="key"
            autoComplete="off"
            type={visible ? 'text' : 'password'}
            placeholder={t.pasteKey}
            required
            value={key}
            onChange={(e) => write(e.target.value)}
          />
          <button
            type="button"
            className="icon"
            title={visible ? t.hideKey : t.showKey}
            onClick={() => toggle(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <label>
          {t.model}
          <input
            id="model"
            value={model}
            required
            onChange={(e) => set(e.target.value)}
            placeholder={t.modelHintId}
          />
        </label>
        <p className="info">
          <ShieldCheck />
          {t.keyNotice.replace('{base}', () => base || t.address)}
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <footer>
          {current && (
            <button type="button" className="danger push" onClick={() => apply()}>
              {t.clearKey}
            </button>
          )}
          <button type="button" className="outline" onClick={close}>
            {t.cancel}
          </button>
          <button className="primary">{t.useKey}</button>
        </footer>
      </form>
    </Modal>
  )
}

export function Review({
  draft,
  apply,
  close,
  edit = false,
}: {
  draft: Draft
  apply: (q: Draft) => void
  close: () => void
  edit?: boolean
}) {
  const { t } = useLanguage()
  const [data, set] = useState(draft)
  const field = (
    key: 'title' | 'question' | 'answer' | 'explanation',
    name: string,
    max: number,
    rows = 1,
  ) => {
    const props = {
      value: data[key],
      required: true,
      maxLength: max,
      onChange: (e: { target: { value: string } }) => set({ ...data, [key]: e.target.value }),
    }
    return (
      <label>
        {name}
        {rows === 1 ? <input {...props} /> : <textarea {...props} rows={rows} />}
      </label>
    )
  }
  return (
    <Modal title={edit ? t.editExercise : t.review} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          apply(data)
        }}
      >
        {field('title', t.title, 72)}
        {field('question', t.question, 2400, 3)}
        {field('answer', t.answer, 1800, 2)}
        {field('explanation', t.explanation, 3200, 3)}
        <label className="row verify">
          <input type="checkbox" key={JSON.stringify(data)} required />
          {t.checked}
        </label>
        <footer>
          <button className="outline" type="button" onClick={close}>
            {t.cancel}
          </button>
          <button className="primary" disabled={Object.values(data).some((v) => !v.trim())}>
            {edit ? t.saveQuestion : t.addQuestion}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
