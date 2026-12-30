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
          <button className="icon" type="button" title="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

const providers = [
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
    '阿里云百炼',
    'https://dashscope.aliyuncs.com/compatible-mode/v1',
    'qwen-plus',
    'https://bailian.console.aliyun.com/',
  ],
  [
    '硅基流动',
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
  ['自定义 · OpenAI 兼容', '', '', ''],
]
export const nameOf = (c: Connection) => providers.find((v) => v[1] === c.base)?.[0] || '自定义'
export function ApiModal({
  current,
  close,
  apply,
}: {
  current?: Connection
  close: () => void
  apply: (c?: Connection) => void
}) {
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
    <Modal title="接入自己的 API" close={close}>
      <p>本地练习无需密钥。AI 按所选平台计费，框选出题需要支持看图的模型。</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const c = { base: base.trim().replace(/\/+$/, ''), model: model.trim(), key: key.trim() }
          const hint = connectionError(c)
          if (hint) return setError(hint)
          if (c.base.includes(c.key) || c.model.includes(c.key) || /^sk-/i.test(c.model))
            return setError('密钥只能填写在 API Key 栏。')
          apply(c)
        }}
      >
        <label>
          服务商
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
                {i === 0 ? v + '  ·  推荐' : v}
              </option>
            ))}
          </select>
        </label>
        {selected === 0 && (
          <p className="routeInfo">推荐 LinoRoute，用一把密钥切换多家模型。服务由项目作者运营。</p>
        )}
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
              前往 {name}
              <ArrowRight />
            </a>
          )}
        </div>
        <div className="keyRow">
          <input
            id="key"
            autoComplete="off"
            type={visible ? 'text' : 'password'}
            placeholder="粘贴当前服务商的密钥"
            required
            value={key}
            onChange={(e) => write(e.target.value)}
          />
          <button
            type="button"
            className="icon"
            title={visible ? '隐藏密钥' : '显示密钥'}
            onClick={() => toggle(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <label>
          模型 ID
          <input
            id="model"
            value={model}
            required
            onChange={(e) => set(e.target.value)}
            placeholder="输入完整模型 ID"
          />
        </label>
        <p className="info">
          <ShieldCheck />
          密钥仅留在当前页，刷新即清除。确认发送后浏览器直连 {base || '所选地址'}，需服务商允许跨域请求。
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <footer>
          {current && (
            <button type="button" className="danger push" onClick={() => apply()}>
              清除密钥
            </button>
          )}
          <button type="button" className="outline" onClick={close}>
            取消
          </button>
          <button className="primary">本页使用</button>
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
    <Modal title={edit ? '编辑课堂练习' : '核对练习题'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          apply(data)
        }}
      >
        {field('title', '标题', 72)}
        {field('question', '题干', 2400, 3)}
        {field('answer', '答案', 1800, 2)}
        {field('explanation', '解析', 3200, 3)}
        <label className="row verify">
          <input type="checkbox" key={JSON.stringify(data)} required />
          我已核对题目、答案和解析
        </label>
        <footer>
          <button className="outline" type="button" onClick={close}>
            取消
          </button>
          <button className="primary" disabled={Object.values(data).some((v) => !v.trim())}>
            {edit ? '保存题卡' : '加入课堂'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
