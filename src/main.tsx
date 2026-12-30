import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CloudOff,
  Copy,
  Download,
  Ellipsis,
  Eraser,
  Eye,
  EyeOff,
  FileDown,
  FilePlus2,
  FolderOpen,
  Grid2X2,
  Highlighter,
  ImagePlus,
  KeyRound,
  Layers3,
  Maximize2,
  Minus,
  MousePointer2,
  PanelLeft,
  PenLine,
  Pencil,
  Play,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Scan,
  Sparkles,
  SquarePen,
  Trash2,
  TriangleRight,
  Undo2,
  X,
} from 'lucide-react'
import Board from './Board'
import Assistant from './Assistant'
import { ApiModal, Modal, Review, nameOf } from './Dialogs'
import {
  demo,
  newSheet,
  proofSheet,
  exerciseSheet,
  snapshot,
  readBook,
  saveBook,
  pictureFrom,
  download,
  serialize,
  deserialize,
  type Sheet,
  type Lesson,
} from './lesson'
import type { Box, Tool } from './Ink'
import type { Connection, Draft } from './questions'
import { printHandout } from './handout'
import './style.css'

type Snap = { book: Lesson; at: number }
type Stack = { now: Snap; past: Snap[]; future: Snap[] }
type Panel = 'api' | 'add' | 'file' | 'export' | 'edit' | 'actions' | 'help' | 'replace' | 'remove'
const init = (book: Lesson): Stack => ({ now: { book, at: 0 }, past: [], future: [] })
const tools = [
  ['select', '选择与拖动', MousePointer2],
  ['pen', '画笔', PenLine],
  ['highlight', '荧光笔', Highlighter],
  ['eraser', '橡皮擦', Eraser],
  ['crop', '框选出题', Scan],
] as const
const colors = ['#254fd3', '#182b44', '#ef5345', '#008c76', '#ffb52f']
function Icon({
  title,
  action,
  children,
  off = false,
  pressed,
}: {
  title: string
  action: () => void
  children: ReactNode
  off?: boolean
  pressed?: boolean
}) {
  return (
    <button
      className="icon"
      aria-label={title}
      title={title}
      onClick={action}
      disabled={off}
      aria-pressed={pressed}
    >
      {children}
    </button>
  )
}
function Entry({
  action,
  icon,
  title,
  hint,
  disabled = false,
}: {
  action: () => void
  icon: ReactNode
  title: string
  hint?: string
  disabled?: boolean
}) {
  return (
    <button className="entry" onClick={action} disabled={disabled}>
      {icon}
      <span>
        {title}
        {hint && <small>{hint}</small>}
      </span>
      <ChevronRight />
    </button>
  )
}
function App({ start, readError }: { start: Lesson; readError: boolean }) {
  const [stack, update] = useState(() => init(start))
  const [lesson, lecture] = useState<Stack>()
  const {
    now: { book, at },
    past,
    future,
  } = stack
  const [live, preview] = useState<Sheet>()
  const page = live ?? book.pages[at]
  const [api, setApi] = useState<Connection>()
  const [mode, switchMode] = useState<'local' | 'ai'>('local')
  const [status, save] = useState(readError ? '未保存' : '本机已保存')
  const [toast, tell] = useState(readError ? '未能读取本机记录，请及时导出课件。' : '')
  const [panel, open] = useState<Panel>()
  const [draft, review] = useState<Draft>()
  const [pending, replace] = useState<Lesson>()
  const [side, showSide] = useState(innerWidth >= 990)
  const [right, showRight] = useState(innerWidth >= 840)
  const [tool, setActiveTool] = useState<Tool>('select')
  const [color, paint] = useState(colors[0])
  const [grid, showGrid] = useState(true)
  const [reveal, see] = useState(start.pages[0].kind === 'proof')
  const [zoom, setZoom] = useState(1)
  const [crop, setCrop] = useState<{ image: string; box: Box }>()
  const svg = useRef<SVGSVGElement>(null)
  const picFile = useRef<HTMLInputElement>(null)
  const projectFile = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const [boardWidth, fit] = useState(800)
  const cropTask = useRef(0)
  const mounted = useRef(false)
  const modal = !!panel || !!draft
  const close = () => {
    open(undefined)
    review(undefined)
  }
  const total = book.pages.length
  function clearCrop() {
    ++cropTask.current
    setCrop(undefined)
  }
  function resetView(p: Sheet) {
    close()
    preview(undefined)
    clearCrop()
    setZoom(1)
    setActiveTool('select')
    see(!lesson && p.kind === 'proof')
    if (innerWidth < 990) showSide(false)
    if (innerWidth < 840) showRight(false)
    canvas.current?.scrollTo(0, 0)
  }
  function commit(next: Lesson, index = at) {
    function rejectChange(reason: string) {
      preview(undefined)
      if (modal) window.alert(reason)
      else tell(reason)
      return false
    }
    if (next.pages.length > 150) return rejectChange('一份课件最多 150 页，请另建课件。')
    let points = 0
    for (const p of next.pages) {
      if (p.strokes.length >= 5000) return rejectChange('本页笔迹过多，请换一页继续书写。')
      for (const stroke of p.strokes) points += stroke.points.length
    }
    if (points >= 500000) return rejectChange('课件笔迹过多，请另建课件。')
    if (next.pages.some((s) => s.picture) && new Blob([serialize(next)]).size > 64 * 1024 * 1024) {
      return rejectChange('课件大小超过 64 MB，请先移除一些图片。')
    }
    update({ past: [...past.slice(-39), stack.now], now: { book: next, at: index }, future: [] })
    preview(undefined)
    clearCrop()
    if (index !== at || book.pages[at].id !== next.pages[index].id) resetView(next.pages[index])
    return true
  }
  function patch(fields: Partial<Sheet>, moving = false) {
    const result = { ...page, ...fields }
    if (moving) {
      preview(result)
      return
    }
    return commit({ ...book, pages: book.pages.map((p, i) => (i === at ? result : p)) })
  }
  function go(n: number) {
    if (n < 0 || n >= total) return
    resetView(book.pages[n])
    update({ ...stack, now: { book, at: n } })
  }
  function undo(back: boolean) {
    const next = back ? past.at(-1) : future[0]
    if (!next) return
    resetView(next.book.pages[next.at])
    update({
      now: next,
      past: back ? past.slice(0, -1) : [...past, stack.now],
      future: back ? [stack.now, ...future] : future.slice(1),
    })
  }
  function insert(sheet: Sheet) {
    const list = book.pages.slice()
    list.splice(at + 1, 0, sheet)
    return commit({ ...book, pages: list }, at + 1)
  }
  function move(step: number) {
    const list = book.pages.slice()
    list.splice(at, 1)
    list.splice(at + step, 0, page)
    commit({ ...book, pages: list }, at + step)
  }
  function begin() {
    lecture(stack)
    update({
      past: [],
      future: [],
      now: { book: { ...book, pages: book.pages.map((p) => ({ ...p, strokes: [] })) }, at },
    })
    resetView(page)
    see(false)
    document.documentElement.requestFullscreen?.().catch(() => {})
  }
  function leave() {
    if (!lesson) return
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    update(lesson)
    lecture(undefined)
    resetView(lesson.now.book.pages[lesson.now.at])
    see(lesson.now.book.pages[lesson.now.at].kind === 'proof')
  }
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (lesson) return
    let cancelled = false
    save('保存中…')
    saveBook(book)
      .then(() => {
        if (!cancelled) save('本机已保存')
      })
      .catch(() => {
        if (!cancelled) {
          save('未保存')
          tell('本机存储不可用，请及时导出课件。')
        }
      })
    return () => {
      cancelled = true
    }
  }, [book, lesson])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => tell(''), 3300)
    return () => clearTimeout(id)
  }, [toast])
  useEffect(() => {
    const el = canvas.current!
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      fit(Math.floor(Math.min(width, height * 1.5)))
    })
    observer.observe(el)
    const onResize = () => {
      if (innerWidth < 990) showSide(false)
      if (innerWidth < 840) showRight(false)
    }
    window.addEventListener('resize', onResize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [])
  async function addPicture(file: File) {
    try {
      const picture = await pictureFrom(file)
      const added =
        page.kind === 'note' && !page.picture && !page.body && !page.strokes.length
          ? patch({ picture })
          : insert({ ...newSheet('图片讲解'), picture })
      if (!added) return
      setActiveTool('select')
      tell('图片已放入板书，拖动可调整位置。')
    } catch (e) {
      tell(e instanceof Error ? e.message : '图片读取失败。')
    }
  }
  async function loadProject(file: File) {
    try {
      if (file.size > 64 * 1024 * 1024) throw Error()
      replace(deserialize(await file.text()))
      open('replace')
    } catch {
      tell('请导入有效的 Lino Class 课件文件，大小不超过 64 MB。')
    }
  }
  async function clip(box: Box) {
    const task = ++cropTask.current
    try {
      const image = await snapshot(svg.current!, box)
      if (task !== cropTask.current) return
      setCrop({ box, image })
      switchMode('ai')
      showRight(true)
      if (innerWidth < 990) showSide(false)
    } catch {
      tell('框选失败，请重新框选。')
    }
  }
  function setTool(t: Tool) {
    setActiveTool(t)
    if (t === 'crop') {
      clearCrop()
      if (innerWidth < 840) showRight(false)
      tell('在白板上拖出矩形，确认前不会发送。')
    }
    if (t === 'highlight' && color === colors[0]) paint(colors[4])
    if (t === 'pen' && color === colors[4]) paint(colors[0])
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        modal ||
        document.querySelector('dialog[open]') ||
        (e.target as HTMLElement).closest('input, textarea, select,[role=slider]')
      )
        return
      if (e.key === 'Escape') {
        if (lesson) leave()
        else {
          setTool('select')
          clearCrop()
          if (innerWidth < 840) showRight(false)
          if (innerWidth < 990) showSide(false)
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        undo(!e.shiftKey)
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(at + 1)
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(at - 1)
      if (e.key === ' ' && lesson && !(e.target as HTMLElement).closest('button')) {
        e.preventDefault()
        see(!reveal)
      }
    }
    function paste(e: ClipboardEvent) {
      if (
        modal ||
        lesson ||
        document.querySelector('dialog[open]') ||
        (e.target as HTMLElement).closest('input,textarea')
      )
        return
      const img = e.clipboardData?.files[0]
      if (img?.type.startsWith('image/')) {
        e.preventDefault()
        void addPicture(img)
      }
    }
    document.addEventListener('keydown', key)
    document.addEventListener('paste', paste)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('paste', paste)
    }
  })
  const capture = async () => {
    try {
      download(await snapshot(svg.current!), page.title + '.png')
      close()
    } catch {
      tell('导出图片失败，请稍后重试。')
    }
  }
  function print(teacher: boolean) {
    try {
      printHandout(book, teacher)
      close()
    } catch {
      tell('请先加入一道核对过的练习题。')
    }
  }
  const count = book.pages.filter((s) => s.kind === 'exercise').length
  const edit = () => {
    if (page.exercise) review(page.exercise)
    open('edit')
  }
  const nav = (
    <div className="row pager">
      <Icon title="上一页" action={() => go(at - 1)} off={!at}>
        <ChevronLeft />
      </Icon>
      <span>
        {at + 1} / {total}
      </span>
      <Icon title="下一页" action={() => go(at + 1)} off={at === total - 1}>
        <ChevronRight />
      </Icon>
    </div>
  )
  const rail = side && !lesson,
    assist = right && !lesson
  useEffect(() => {
    if (rail) document.querySelector('.slide.selected')?.scrollIntoView({ block: 'nearest' })
  }, [rail, at])
  return (
    <main className={'app' + (lesson ? ' teaching' : '')}>
      <header>
        {!lesson ? (
          <>
            <div className="brand">
              <img src="./mark.svg" alt="Lino Class" />
              <span aria-hidden="true">Lino Class</span>
            </div>
            <button className="bookName" title="课件菜单" onClick={() => open('file')}>
              <span>{book.title}</span>
              <ChevronDown />
            </button>
            <span className="saveState">
              {status === '未保存' ? <CloudOff /> : <CheckCircle2 />}
              {status}
            </span>
            <div className="row topActions">
              <button title="设置 API" onClick={() => open('api')}>
                <KeyRound />
                {api ? nameOf(api) : '接入 API'}
              </button>
              <button className="outline" onClick={() => open('export')} title="导出">
                <Download />
                <span>导出</span>
              </button>
              <button className="primary" onClick={begin}>
                <Play fill="currentColor" />
                <span>开始授课</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <strong className="classTitle">{book.title}</strong>
            {nav}
            <button className="outline" onClick={leave}>
              <X />
              结束授课
            </button>
          </>
        )}
      </header>
      <div className="workspace">
        {rail && (
          <aside className="rail">
            <div className="sideHead">
              <div>
                <Layers3 />
                课堂流程
              </div>
              <Icon title="收起课堂流程" action={() => showSide(false)}>
                <PanelLeft />
              </Icon>
            </div>
            <div className="railList">
              {book.pages.map((s, i) => (
                <div className={'slide' + (i === at ? ' selected' : '')} key={s.id}>
                  <button
                    className="thumbBtn"
                    aria-current={i === at ? 'step' : undefined}
                    onClick={() => go(i)}
                  >
                    <div className="thumb">
                      <Board page={s} revealed={s.kind === 'proof'} grid={false} />
                    </div>
                    <span className="slideText">
                      <i>{String(i + 1).padStart(2, '0')}</i>
                      <span>{s.title}</span>
                    </span>
                  </button>
                  <button
                    aria-label={s.title + ' 页面操作'}
                    className="more"
                    onClick={() => {
                      if (at !== i) go(i)
                      open('actions')
                    }}
                  >
                    <Ellipsis />
                  </button>
                </div>
              ))}
              <button className="addButton" onClick={() => open('add')}>
                <Plus />
                添加页面
              </button>
            </div>
            <button className="help" onClick={() => open('help')}>
              <CircleHelp />
              使用指南
            </button>
          </aside>
        )}
        {rail && (
          <button className="scrim left" aria-label="关闭课堂流程" onClick={() => showSide(false)} />
        )}
        <section className="studio">
          <div className="boardHead">
            {!lesson && !rail && (
              <Icon
                title="课堂流程"
                action={() => {
                  showSide(true)
                  if (innerWidth < 990) showRight(false)
                }}
              >
                <PanelLeft />
              </Icon>
            )}
            {!lesson && (
              <>
                <button className="editTitle" title="编辑页面" onClick={edit}>
                  <span>{page.title}</span>
                  <Pencil />
                </button>
                <Icon title="添加页面" action={() => open('add')}>
                  <Plus />
                </Icon>
              </>
            )}
            <div className="row controls">
              {page.kind !== 'note' && (
                <button className="reveal" aria-pressed={reveal} onClick={() => see(!reveal)}>
                  {reveal ? <EyeOff /> : <Eye />}
                  {reveal ? '隐藏' : '揭示'}
                  {page.kind === 'proof' ? '结论' : '答案'}
                </button>
              )}
              {page.kind === 'proof' && (
                <Icon title="重置边长" action={() => patch({ a: 3, b: 4 })}>
                  <RotateCcw />
                </Icon>
              )}
              {!lesson && !assist && (
                <button
                  className="reveal"
                  title="出题助手"
                  onClick={() => {
                    showRight(true)
                    if (innerWidth < 990) showSide(false)
                  }}
                >
                  <Sparkles />
                  出题
                </button>
              )}
            </div>
          </div>
          <div className="view">
            <div className="scrollBoard" ref={canvas}>
              <div
                className="paper"
                style={{ width: boardWidth * zoom, touchAction: tool === 'select' ? 'auto' : 'none' }}
              >
                <Board
                  key={page.id}
                  svgRef={svg}
                  page={page}
                  revealed={reveal}
                  grid={grid}
                  patch={patch}
                  color={color}
                  tool={tool}
                  box={crop?.box}
                  onCrop={clip}
                />
              </div>
            </div>
          </div>
          {zoom <= 1 && (
            <section className="touchDetail" aria-label="当前页面详情">
              {page.kind === 'proof' ? (
                <>
                  <p>{page.body}</p>
                  <div className="legControls">
                    {(['a', 'b'] as const).map((leg) => (
                      <div key={leg} className={'leg leg-' + leg}>
                        <Icon
                          title={'减小直角边 ' + leg}
                          off={page[leg] <= 2}
                          action={() => patch({ [leg]: page[leg] - 1 })}
                        >
                          <Minus />
                        </Icon>
                        <strong>
                          {leg} = {page[leg]}
                        </strong>
                        <Icon
                          title={'增大直角边 ' + leg}
                          off={page[leg] >= 8}
                          action={() => patch({ [leg]: page[leg] + 1 })}
                        >
                          <Plus />
                        </Icon>
                      </div>
                    ))}
                  </div>
                  <div className="sum">
                    {page.a}² ＋ {page.b}² ＝ {reveal ? page.a ** 2 + page.b ** 2 : '?'}
                  </div>
                </>
              ) : (
                <>
                  <p>
                    {page.body ||
                      (page.picture
                        ? '切换到选择工具，拖动图片调整位置。'
                        : '选择画笔开始书写，或点击编辑按钮输入板书。')}
                  </p>
                  {page.exercise && reveal && (
                    <p>
                      <b>答案　{page.exercise.answer}</b>
                      <br />
                      {page.exercise.explanation}
                    </p>
                  )}
                </>
              )}
            </section>
          )}
          <div className="toolbar">
            <div className="tools">
              {tools.map(([id, text, C]) =>
                lesson && id === 'crop' ? null : (
                  <Icon key={id} title={text} pressed={tool === id} action={() => setTool(id)}>
                    <C />
                  </Icon>
                ),
              )}
              {!lesson && (
                <>
                  <Icon title="插入图片" action={() => picFile.current?.click()}>
                    <ImagePlus />
                  </Icon>
                  <Icon title="编辑文字" action={edit}>
                    <SquarePen />
                  </Icon>
                </>
              )}
              <span className="divider" />
              <div className="inks">
                {colors.map((c, i) => (
                  <button
                    aria-pressed={color === c}
                    title={['蓝色', '墨黑', '朱红', '青绿', '金黄'][i]}
                    key={c}
                    onClick={() => {
                      paint(c)
                      if (tool !== 'highlight') setActiveTool('pen')
                    }}
                  >
                    <span style={{ background: c }} />
                  </button>
                ))}
              </div>
              <span className="divider" />
              <Icon title="撤销" action={() => undo(true)} off={!past.length}>
                <Undo2 />
              </Icon>
              <Icon title="重做" action={() => undo(false)} off={!future.length}>
                <Redo2 />
              </Icon>
            </div>
          </div>
          <div className="boardFoot">
            {!lesson ? nav : <span />}
            <span className="tip">
              {lesson
                ? '课堂批注仅本次可见'
                : tool === 'crop'
                  ? '框选后预览发送范围'
                  : tool === 'select' && page.kind === 'proof'
                    ? '拖动蓝色或绿色圆点，改变直角边长'
                    : tool === 'select'
                      ? '点击标题或编辑按钮修改内容'
                      : '使用鼠标、手写笔或触摸屏批注'}
            </span>
            <div className="row scale">
              <Icon title="点阵背景" pressed={grid} action={() => showGrid(!grid)}>
                <Grid2X2 />
              </Icon>
              <Icon title="缩小" off={zoom <= 0.75} action={() => setZoom(zoom - 0.25)}>
                <Minus />
              </Icon>
              <button className="percent" onClick={() => setZoom(1)} title="重置缩放">
                {zoom * 100}%
              </button>
              <Icon title="放大" off={zoom >= 3} action={() => setZoom(zoom + 0.25)}>
                <Plus />
              </Icon>
              <Icon
                title="适应窗口"
                action={() => {
                  setZoom(1)
                  canvas.current?.scrollTo(0, 0)
                }}
              >
                <Maximize2 />
              </Icon>
            </div>
          </div>
        </section>
        {assist && (
          <button className="scrim right" aria-label="关闭出题助手" onClick={() => showRight(false)} />
        )}
        {!lesson && (
          <Assistant
            hidden={!assist}
            key={page.id}
            page={page}
            connection={api}
            configure={() => open('api')}
            direction={mode}
            switchMode={(m) => {
              switchMode(m)
              if (m === 'local') {
                clearCrop()
                setActiveTool('select')
              }
            }}
            image={crop?.image}
            crop={() => setTool('crop')}
            clear={() => {
              clearCrop()
              setActiveTool('select')
            }}
            review={review}
            close={() => showRight(false)}
          />
        )}
      </div>
      <input
        ref={picFile}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          if (e.target.files?.[0]) void addPicture(e.target.files[0])
          e.target.value = ''
        }}
      />
      <input
        ref={projectFile}
        type="file"
        accept=".json"
        hidden
        onChange={(e) => {
          if (e.target.files?.[0]) void loadProject(e.target.files[0])
          e.target.value = ''
        }}
      />
      {panel === 'api' && (
        <ApiModal
          current={api}
          close={close}
          apply={(c) => {
            setApi(c)
            switchMode(c ? 'ai' : 'local')
            close()
            if (c) showRight(true)
            tell(c ? '已启用 ' + nameOf(c) : '密钥已清除')
          }}
        />
      )}
      {draft && (
        <Review
          draft={draft}
          edit={panel === 'edit'}
          close={close}
          apply={(d) => {
            const added =
              panel === 'edit'
                ? patch({
                    title: d.title,
                    body: d.question,
                    exercise: d,
                    sketch: d.question === page.body ? page.sketch : undefined,
                  })
                : insert(exerciseSheet(d))
            if (!added) return
            close()
            see(false)
            tell('题卡已保存，答案已隐藏。')
          }}
        />
      )}
      {panel === 'add' && (
        <Modal title="添加课堂页面" close={close}>
          <Entry
            title="空白板书"
            icon={<FilePlus2 />}
            hint="书写、插入截图或输入文字"
            action={() => insert(newSheet())}
          />
          <Entry
            title="互动探究 · 勾股定理"
            icon={<TriangleRight />}
            hint="拖动直角边，验证面积关系"
            action={() => insert(proofSheet())}
          />
          <Entry
            title="手动编写练习"
            icon={<SquarePen />}
            hint="填写题干和教师解析"
            action={() => {
              close()
              review({ title: '随堂练习', question: '', answer: '', explanation: '', level: '基础' })
            }}
          />
          <Entry
            title="从图片新建"
            icon={<ImagePlus />}
            hint="PNG、JPEG、WebP，最大 12 MB"
            action={() => {
              close()
              picFile.current?.click()
            }}
          />
        </Modal>
      )}
      {panel === 'actions' && (
        <Modal title="页面操作" close={close}>
          <Entry title="编辑内容" icon={<Pencil />} action={edit} />
          <Entry
            title="复制页面"
            icon={<Copy />}
            action={() => insert({ ...page, id: crypto.randomUUID() })}
          />
          <Entry title="向前移动" icon={<ArrowUp />} disabled={at === 0} action={() => move(-1)} />
          <Entry
            title="向后移动"
            icon={<ArrowDown />}
            disabled={at === total - 1}
            action={() => move(1)}
          />
          {page.picture && (
            <Entry
              title="移除图片"
              action={() => {
                patch({ picture: undefined })
                close()
              }}
              icon={<ImagePlus />}
            />
          )}
          <Entry
            title="删除页面"
            disabled={total === 1}
            icon={<Trash2 />}
            action={() => open('remove')}
          />
        </Modal>
      )}
      {panel === 'remove' && (
        <Modal title="删除页面" close={close}>
          <p>确定删除「{page.title}」吗？</p>
          <footer>
            <button className="outline" onClick={close}>
              取消
            </button>
            <button
              className="primary"
              onClick={() => {
                commit(
                  { ...book, pages: book.pages.filter((_, i) => i !== at) },
                  Math.min(total - 2, at),
                )
                close()
              }}
            >
              确认删除
            </button>
          </footer>
        </Modal>
      )}
      {panel === 'edit' && !draft && (
        <Modal title="编辑页面" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              patch({
                title: String(f.get('title')).trim() || '空白板书',
                body: String(f.get('body')).trim(),
              })
              close()
            }}
          >
            <label>
              页面标题
              <input name="title" required maxLength={48} defaultValue={page.title} />
            </label>
            <label>
              {page.kind === 'proof' ? '探究问题' : '板书文字'}
              <textarea
                name="body"
                maxLength={page.kind === 'proof' || page.picture ? 66 : 650}
                rows={6}
                defaultValue={page.body}
              />
            </label>
            <footer>
              <button className="primary">保存</button>
            </footer>
          </form>
        </Modal>
      )}
      {panel === 'file' && (
        <Modal title="我的课件" close={close}>
          <form
            className="rename"
            onSubmit={(e) => {
              e.preventDefault()
              const title = String(new FormData(e.currentTarget).get('name')).trim()
              if (title) {
                commit({ ...book, title })
                close()
              }
            }}
          >
            <input aria-label="课件名称" name="name" required maxLength={72} defaultValue={book.title} />
            <button className="outline">重命名</button>
          </form>
          <Entry
            title="新建课件"
            hint="从空白板书开始"
            icon={<FilePlus2 />}
            action={() => {
              replace({ title: '新课件', pages: [newSheet()] })
              open('replace')
            }}
          />
          <Entry
            title="打开课件文件"
            hint="导入 Lino Class 的 JSON 课件"
            icon={<FolderOpen />}
            action={() => projectFile.current?.click()}
          />
          <Entry
            title="载入勾股定理示例"
            icon={<BookOpen />}
            action={() => {
              replace(demo())
              open('replace')
            }}
          />
          <Entry title="使用指南" icon={<CircleHelp />} action={() => open('help')} />
        </Modal>
      )}
      {panel === 'replace' && pending && (
        <Modal title={'打开「' + pending.title + '」'} close={close}>
          <p>当前浏览器只自动保存一份课件。打开后会替换当前内容，建议先保存一份文件。</p>
          <footer>
            <button className="outline" onClick={() => download(serialize(book), book.title + '.json')}>
              下载当前课件
            </button>
            <button
              className="primary"
              onClick={() => {
                resetView(pending.pages[0])
                update(init(pending))
                replace(undefined)
                switchMode('local')
              }}
            >
              确认打开
            </button>
          </footer>
        </Modal>
      )}
      {panel === 'export' && (
        <Modal title="导出与打印" close={close}>
          <Entry
            action={() => {
              download(serialize(book), book.title + '.json')
              close()
            }}
            icon={<FileDown />}
            title="课件源文件"
            hint="JSON，保留板书、图片和教师答案，可重新导入"
          />
          <Entry
            action={capture}
            icon={<ImagePlus />}
            title="当前板书图片"
            hint="PNG，按当前答案显示状态导出"
          />
          <p>随堂练习 · {count} 道题。可在打印窗口中另存为 PDF。</p>
          <Entry
            action={() => print(false)}
            icon={<Printer />}
            title="学生练习单"
            hint="只含题目与作答区域"
            disabled={!count}
          />
          <Entry
            action={() => print(true)}
            icon={<Check />}
            title="教师解析单"
            hint="包含参考答案和解题过程"
            disabled={!count}
          />
        </Modal>
      )}
      {panel === 'help' && (
        <Modal title="从一节互动课开始" close={close}>
          <p>
            选「选择与拖动」，拖动直角边上的蓝色和绿色圆点。右侧练习会跟随边长更新。用画笔批注，或粘贴题目截图。
          </p>
          <p>
            在「出题助手」中选难度，核对题目后加入课堂。使用 AI
            时可拖框选择一小块板书，确认后再发给模型。
          </p>
          <p>
            「开始授课」会暂时收起备课笔迹和答案。用左右方向键翻页，空格揭示，Esc
            退出。授课中的笔迹和改动在退出后丢弃。
          </p>
          <p>课件保存在此浏览器中。换设备前请导出课件文件。</p>
          <footer>
            <a href="https://github.com/taorobotics/lino-class" target="_blank" rel="noreferrer">
              项目源码
            </a>
            <button className="primary" onClick={close}>
              知道了
            </button>
          </footer>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  )
}
const root = createRoot(document.getElementById('root')!)
readBook()
  .then((book) => root.render(<App start={book || demo()} readError={false} />))
  .catch(() => root.render(<App start={demo()} readError />))
