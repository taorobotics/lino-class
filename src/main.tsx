import { LanguagePicker, LanguageProvider, useLanguage } from './Language'
import { useMemo, useEffect, useRef, useState, type ReactNode } from 'react'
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
  localizeLesson,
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
import { ProjectLinks, SponsorButton, SponsorPanel, repo } from './ProjectLinks'
import { printHandout } from './handout'
import './style.css'

type Snap = { book: Lesson; at: number }
type Stack = { now: Snap; past: Snap[]; future: Snap[] }
type Panel =
  | 'api'
  | 'add'
  | 'file'
  | 'export'
  | 'edit'
  | 'actions'
  | 'help'
  | 'replace'
  | 'remove'
  | 'sponsors'
const init = (book: Lesson): Stack => ({ now: { book, at: 0 }, past: [], future: [] })
const tools = [
  ['select', MousePointer2],
  ['pen', PenLine],
  ['highlight', Highlighter],
  ['eraser', Eraser],
  ['crop', Scan],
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
  const { locale, t } = useLanguage()
  const [stack, update] = useState(() => init(start))
  const [lesson, lecture] = useState<Stack>()
  const {
    now: { book: storedBook, at },
    past,
    future,
  } = stack
  const [live, preview] = useState<Sheet>()
  const book = useMemo(() => localizeLesson(storedBook, locale), [storedBook, locale])
  const page = live ?? book.pages[at]
  const [api, setApi] = useState<Connection>()
  const [mode, switchMode] = useState<'local' | 'ai'>('local')
  const [status, save] = useState<'unsaved' | 'saved' | 'saving'>(readError ? 'unsaved' : 'saved')
  const [toast, tell] = useState(readError ? t.readError : '')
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
    if (next.pages.length > 150) return rejectChange(t.pageLimit)
    let points = 0
    for (const p of next.pages) {
      if (p.strokes.length >= 5000) return rejectChange(t.inkLimit)
      for (const stroke of p.strokes) points += stroke.points.length
    }
    if (points >= 500000) return rejectChange(t.lessonLimit)
    if (next.pages.some((s) => s.picture) && new Blob([serialize(next)]).size > 64 * 1024 * 1024) {
      return rejectChange(t.sizeLimit)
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
    update({ ...stack, now: { book: storedBook, at: n } })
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
    tell('')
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
    save('saving')
    saveBook(storedBook)
      .then(() => {
        if (!cancelled) save('saved')
      })
      .catch(() => {
        if (!cancelled) {
          save('unsaved')
          tell(t.saveError)
        }
      })
    return () => {
      cancelled = true
    }
  }, [storedBook, lesson])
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
      const picture = await pictureFrom(file, locale)
      const added =
        page.kind === 'note' && !page.picture && !page.body && !page.strokes.length
          ? patch({ picture })
          : insert({ ...newSheet(t.imagePage), picture })
      if (!added) return
      setActiveTool('select')
      tell(t.imageAdded)
    } catch (e) {
      tell(e instanceof Error ? e.message : t.imageError)
    }
  }
  async function loadProject(file: File) {
    try {
      if (file.size > 64 * 1024 * 1024) throw Error()
      replace(deserialize(await file.text()))
      open('replace')
    } catch {
      tell(t.importError)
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
      tell(t.cropError)
    }
  }
  function setTool(chosen: Tool) {
    setActiveTool(chosen)
    if (chosen === 'crop') {
      clearCrop()
      if (innerWidth < 840) showRight(false)
      tell(t.cropHint)
    }
    if (chosen === 'highlight' && color === colors[0]) paint(colors[4])
    if (chosen === 'pen' && color === colors[4]) paint(colors[0])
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
      tell(t.exportError)
    }
  }
  function print(teacher: boolean) {
    try {
      printHandout(book, teacher, locale)
      close()
    } catch {
      tell(t.noExercises)
    }
  }
  const count = book.pages.filter((s) => s.kind === 'exercise').length
  const edit = () => {
    if (page.exercise) review(page.exercise)
    open('edit')
  }
  const nav = (
    <div className="row pager">
      <Icon title={t.prev} action={() => go(at - 1)} off={!at}>
        <ChevronLeft />
      </Icon>
      <span>
        {at + 1} / {total}
      </span>
      <Icon title={t.next} action={() => go(at + 1)} off={at === total - 1}>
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
            <button className="bookName" title={t.lessonMenu} onClick={() => open('file')}>
              <span>{book.title}</span>
              <ChevronDown />
            </button>
            <span className="saveState">
              {status === 'unsaved' ? <CloudOff /> : <CheckCircle2 />}
              {t[status]}
            </span>
            <div className="row topActions">
              <ProjectLinks />
              <LanguagePicker />
              <button className="apiButton" title={t.apiSettings} onClick={() => open('api')}>
                <KeyRound />
                {api ? nameOf(api, locale) : t.connect}
              </button>
              <button className="outline" onClick={() => open('export')} title={t.export}>
                <Download />
                <span>{t.export}</span>
              </button>
              <button className="primary" onClick={begin}>
                <Play fill="currentColor" />
                <span>{t.start}</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <strong className="classTitle">{book.title}</strong>
            {nav}
            <button className="outline" onClick={leave}>
              <X />
              {t.end}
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
                {t.plan}
              </div>
              <Icon title={t.collapsePlan} action={() => showSide(false)}>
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
                      <Board locale={locale} page={s} revealed={s.kind === 'proof'} grid={false} />
                    </div>
                    <span className="slideText">
                      <i>{String(i + 1).padStart(2, '0')}</i>
                      <span>{s.title}</span>
                    </span>
                  </button>
                  <button
                    aria-label={s.title + ' · ' + t.actions}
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
                {t.addPage}
              </button>
            </div>
            <div className="railFooter">
              <SponsorButton open={() => open('sponsors')} />
              <ProjectLinks />
              <button className="help" onClick={() => open('help')}>
                <CircleHelp />
                {t.guide}
              </button>
            </div>
          </aside>
        )}
        {rail && (
          <button className="scrim left" aria-label={t.closePlan} onClick={() => showSide(false)} />
        )}
        <section className="studio">
          <div className="boardHead">
            {!lesson && !rail && (
              <Icon
                title={t.plan}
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
                <button className="editTitle" title={t.editPage} onClick={edit}>
                  <span>{page.title}</span>
                  <Pencil />
                </button>
                <Icon title={t.addPage} action={() => open('add')}>
                  <Plus />
                </Icon>
              </>
            )}
            <div className="row controls">
              {page.kind !== 'note' && (
                <button className="reveal" aria-pressed={reveal} onClick={() => see(!reveal)}>
                  {reveal ? <EyeOff /> : <Eye />}
                  {page.kind === 'proof'
                    ? reveal
                      ? t.hideConclusion
                      : t.showConclusion
                    : reveal
                      ? t.hideAnswer
                      : t.showAnswer}
                </button>
              )}
              {page.kind === 'proof' && (
                <Icon title={t.resetLegs} action={() => patch({ a: 3, b: 4 })}>
                  <RotateCcw />
                </Icon>
              )}
              {!lesson && !assist && (
                <button
                  className="reveal"
                  title={t.assistant}
                  onClick={() => {
                    showRight(true)
                    if (innerWidth < 990) showSide(false)
                  }}
                >
                  <Sparkles />
                  {t.ask}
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
                  locale={locale}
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
            <section className="touchDetail" aria-label={t.pageDetails}>
              {page.kind === 'proof' ? (
                <>
                  <p>{page.body}</p>
                  <div className="legControls">
                    {(['a', 'b'] as const).map((leg) => (
                      <div key={leg} className={'leg leg-' + leg}>
                        <Icon
                          title={t.decrease + ' ' + leg}
                          off={page[leg] <= 2}
                          action={() => patch({ [leg]: page[leg] - 1 })}
                        >
                          <Minus />
                        </Icon>
                        <strong>
                          {leg} = {page[leg]}
                        </strong>
                        <Icon
                          title={t.increase + ' ' + leg}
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
                  <p>{page.body || (page.picture ? t.moveImage : t.writeHint)}</p>
                  {page.exercise && reveal && (
                    <p>
                      <b>
                        {t.answer}　{page.exercise.answer}
                      </b>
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
              {tools.map(([id, C]) =>
                lesson && id === 'crop' ? null : (
                  <Icon key={id} title={t[id]} pressed={tool === id} action={() => setTool(id)}>
                    <C />
                  </Icon>
                ),
              )}
              {!lesson && (
                <>
                  <Icon title={t.insertImage} action={() => picFile.current?.click()}>
                    <ImagePlus />
                  </Icon>
                  <Icon title={t.editText} action={edit}>
                    <SquarePen />
                  </Icon>
                </>
              )}
              <span className="divider" />
              <div className="inks">
                {colors.map((c, i) => (
                  <button
                    aria-pressed={color === c}
                    title={[t.blue, t.black, t.red, t.green, t.gold][i]}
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
              <Icon title={t.undo} action={() => undo(true)} off={!past.length}>
                <Undo2 />
              </Icon>
              <Icon title={t.redo} action={() => undo(false)} off={!future.length}>
                <Redo2 />
              </Icon>
            </div>
          </div>
          <div className="boardFoot">
            {!lesson ? nav : <span />}
            <span className="tip">
              {lesson
                ? t.temporaryInk
                : tool === 'crop'
                  ? t.cropPreview
                  : tool === 'select' && page.kind === 'proof'
                    ? t.dragHint
                    : tool === 'select'
                      ? t.editHint
                      : t.drawHint}
            </span>
            <div className="row scale">
              <Icon title={t.grid} pressed={grid} action={() => showGrid(!grid)}>
                <Grid2X2 />
              </Icon>
              <Icon title={t.zoomOut} off={zoom <= 0.75} action={() => setZoom(zoom - 0.25)}>
                <Minus />
              </Icon>
              <button className="percent" onClick={() => setZoom(1)} title={t.zoomReset}>
                {zoom * 100}%
              </button>
              <Icon title={t.zoomIn} off={zoom >= 3} action={() => setZoom(zoom + 0.25)}>
                <Plus />
              </Icon>
              <Icon
                title={t.fit}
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
          <button
            className="scrim right"
            aria-label={t.closeAssistant}
            onClick={() => showRight(false)}
          />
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
            tell(c ? t.enabled.replace('{name}', () => nameOf(c, locale)) : t.keyRemoved)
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
            tell(t.cardSaved)
          }}
        />
      )}
      {panel === 'add' && (
        <Modal title={t.addClassPage} close={close}>
          <Entry
            title={t.blank}
            icon={<FilePlus2 />}
            hint={t.blankHint}
            action={() => insert(newSheet(t.blank))}
          />
          <Entry
            title={t.explore}
            icon={<TriangleRight />}
            hint={t.exploreHint}
            action={() => insert(proofSheet(locale))}
          />
          <Entry
            title={t.manual}
            icon={<SquarePen />}
            hint={t.manualHint}
            action={() => {
              close()
              review({ title: t.exercise, question: '', answer: '', explanation: '', level: '基础' })
            }}
          />
          <Entry
            title={t.fromImage}
            icon={<ImagePlus />}
            hint={t.imageHint}
            action={() => {
              close()
              picFile.current?.click()
            }}
          />
        </Modal>
      )}
      {panel === 'actions' && (
        <Modal title={t.actions} close={close}>
          <Entry title={t.edit} icon={<Pencil />} action={edit} />
          <Entry
            title={t.duplicate}
            icon={<Copy />}
            action={() => insert({ ...page, id: crypto.randomUUID() })}
          />
          <Entry title={t.up} icon={<ArrowUp />} disabled={at === 0} action={() => move(-1)} />
          <Entry
            title={t.down}
            icon={<ArrowDown />}
            disabled={at === total - 1}
            action={() => move(1)}
          />
          {page.picture && (
            <Entry
              title={t.removeImage}
              action={() => {
                patch({ picture: undefined })
                close()
              }}
              icon={<ImagePlus />}
            />
          )}
          <Entry
            title={t.delete}
            disabled={total === 1}
            icon={<Trash2 />}
            action={() => open('remove')}
          />
        </Modal>
      )}
      {panel === 'remove' && (
        <Modal title={t.delete} close={close}>
          <p>{t.deletePrompt.replace('{title}', () => page.title)}</p>
          <footer>
            <button className="outline" onClick={close}>
              {t.cancel}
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
              {t.confirmDelete}
            </button>
          </footer>
        </Modal>
      )}
      {panel === 'edit' && !draft && (
        <Modal title={t.editPage} close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              patch({
                title: String(f.get('title')).trim() || t.blank,
                body: String(f.get('body')).trim(),
              })
              close()
            }}
          >
            <label>
              {t.pageTitle}
              <input name="title" required maxLength={48} defaultValue={page.title} />
            </label>
            <label>
              {page.kind === 'proof' ? t.inquiry : t.boardText}
              <textarea
                name="body"
                maxLength={page.kind === 'proof' || page.picture ? 66 : 650}
                rows={6}
                defaultValue={page.body}
              />
            </label>
            <footer>
              <button className="primary">{t.save}</button>
            </footer>
          </form>
        </Modal>
      )}
      {panel === 'file' && (
        <Modal title={t.myLesson} close={close}>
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
            <input
              aria-label={t.lessonName}
              name="name"
              required
              maxLength={72}
              defaultValue={book.title}
            />
            <button className="outline">{t.rename}</button>
          </form>
          <Entry
            title={t.newLesson}
            hint={t.startBlank}
            icon={<FilePlus2 />}
            action={() => {
              replace({ title: t.untitled, pages: [newSheet(t.blank)] })
              open('replace')
            }}
          />
          <Entry
            title={t.open}
            hint={t.importHint}
            icon={<FolderOpen />}
            action={() => projectFile.current?.click()}
          />
          <Entry
            title={t.loadDemo}
            icon={<BookOpen />}
            action={() => {
              replace(demo(locale))
              open('replace')
            }}
          />
          <Entry title={t.guide} icon={<CircleHelp />} action={() => open('help')} />
        </Modal>
      )}
      {panel === 'replace' && pending && (
        <Modal title={t.openTitle.replace('{title}', () => pending.title)} close={close}>
          <p>{t.replaceHint}</p>
          <footer>
            <button className="outline" onClick={() => download(serialize(book), book.title + '.json')}>
              {t.download}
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
              {t.confirmOpen}
            </button>
          </footer>
        </Modal>
      )}
      {panel === 'export' && (
        <Modal title={t.print} close={close}>
          <Entry
            action={() => {
              download(serialize(book), book.title + '.json')
              close()
            }}
            icon={<FileDown />}
            title={t.sourceFile}
            hint={t.sourceHint}
          />
          <Entry action={capture} icon={<ImagePlus />} title={t.png} hint={t.pngHint} />
          <p>{t.count.replace('{count}', String(count))}</p>
          <Entry
            action={() => print(false)}
            icon={<Printer />}
            title={t.student}
            hint={t.studentHint}
            disabled={!count}
          />
          <Entry
            action={() => print(true)}
            icon={<Check />}
            title={t.teacher}
            hint={t.teacherHint}
            disabled={!count}
          />
        </Modal>
      )}
      {panel === 'sponsors' && (
        <Modal title={t.sponsors + ' · LinoRoute'} close={close}>
          <SponsorPanel />
        </Modal>
      )}
      {panel === 'help' && (
        <Modal title={t.help} close={close}>
          <p>{t.helpDrag}</p>
          <p>{t.helpQuestions}</p>
          <p>{t.helpPresent}</p>
          <p>{t.helpSave}</p>
          <footer>
            <a href={repo} target="_blank" rel="noreferrer">
              <img src="./github.svg" width="17" height="17" alt="" />
              {t.source}
            </a>
            <button className="primary" onClick={close}>
              {t.ok}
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
function render(start: Lesson, readError = false) {
  root.render(
    <LanguageProvider>
      <App start={start} readError={readError} />
    </LanguageProvider>,
  )
}
readBook()
  .then((book) => render(book || demo()))
  .catch(() => render(demo(), true))
