import { embedBoardFonts } from './fonts.ts'
import { languages, parseLocale, tr, type Locale } from './i18n.ts'
import type { Draft } from './questions.ts'
import type { Stroke, Box } from './Ink.tsx'

export type Sheet = {
  id: string
  title: string
  body: string
  kind: 'proof' | 'note' | 'exercise'
  a: number
  b: number
  strokes: Stroke[]
  exercise?: Draft
  sketch?: 'ladder' | 'path'
  picture?: Box & { src: string }
}
export type Lesson = { title: string; pages: Sheet[] }
export const newSheet = (title = '空白板书', body = ''): Sheet => ({
  id: crypto.randomUUID(),
  kind: 'note',
  title,
  body,
  strokes: [],
  a: 3,
  b: 4,
})
function examples(locale: Locale) {
  const text = (zh: string, hant: string, en: string, ja: string) => tr(locale, zh, hant, en, ja)
  const answer = text('4 米', '4 公尺', '4 m', '4 m')
  const ladder: Draft = {
    title: text(
      '梯子能靠多高？',
      '梯子能靠多高？',
      'How high does the ladder reach?',
      'はしごは何 m の高さまで届く？',
    ),
    level: '变式',
    question: text(
      '一架长 5 米的梯子靠在竖直的墙上，梯脚距离墙面 3 米。地面水平，梯子的顶端离地面多高？',
      '一架長 5 公尺的梯子靠在垂直的牆上，梯腳距離牆面 3 公尺。地面水平，梯子的頂端離地面多高？',
      'A 5 m ladder leans against a vertical wall. Its foot is 3 m from the wall on level ground. How high up the wall does it reach?',
      '長さ 5 m のはしごを垂直な壁に立てかけました。水平な地面の上で、はしごの下端は壁から 3 m 離れています。上端の高さは何 m ですか。',
    ),
    answer,
    explanation: text(
      '梯子是直角三角形的斜边。设高度为 h 米，则 h² + 3² = 5²，所以 h² = 16。高度为正，得到 h = 4。',
      '梯子是直角三角形的斜邊。設高度為 h 公尺，則 h² + 3² = 5²，所以 h² = 16。高度為正，得到 h = 4。',
      'The ladder is the hypotenuse. For a height of h metres, h² + 3² = 5², so h² = 16. The height is positive, so h = 4.',
      'はしごが直角三角形の斜辺です。高さを h m とすると、h² + 3² = 5² より h² = 16。高さは正なので h = 4 です。',
    ),
  }
  const path: Draft = {
    title: text(
      '走对角线能省多远？',
      '走對角線能省多遠？',
      'How much shorter is the shortcut?',
      '近道で何 m 短くなる？',
    ),
    level: '挑战',
    question: text(
      '一块长方形草坪长 12 米、宽 5 米。从一个角到对角，沿两条边走比沿对角线直走多走多少米？',
      '一塊長方形草坪長 12 公尺、寬 5 公尺。從一個角走到對角，沿兩條邊走比沿對角線直走多走多少公尺？',
      'A rectangular lawn is 12 m long and 5 m wide. To reach the opposite corner, how much farther would you walk along two edges than straight across the diagonal?',
      '縦 5 m、横 12 m の長方形の芝生があります。一つの頂点から向かいの頂点まで、2 辺に沿って歩くと、対角線を通るより何 m 長くなりますか。',
    ),
    answer,
    explanation: text(
      '对角线长度为 √(12² + 5²) = 13 米。沿两条边要走 12 + 5 = 17 米，两条路线相差 17 − 13 = 4 米。',
      '對角線長度為 √(12² + 5²) = 13 公尺。沿兩條邊要走 12 + 5 = 17 公尺，兩條路線相差 17 − 13 = 4 公尺。',
      'The diagonal is √(12² + 5²) = 13 m. The two edges add up to 12 + 5 = 17 m. The difference is 17 − 13 = 4 m.',
      '対角線は √(12² + 5²) = 13 m。2 辺の長さの和は 12 + 5 = 17 m なので、差は 17 − 13 = 4 m です。',
    ),
  }
  return {
    title: text(
      '八年级数学 · 勾股定理',
      '八年級數學 · 畢氏定理',
      'Grade 8 Math · Pythagorean theorem',
      '数学 · 三平方の定理',
    ),
    proof: {
      title: text('勾股定理', '畢氏定理', 'Pythagorean theorem', '三平方の定理'),
      body: text(
        '改变两条直角边，观察三个正方形的面积有什么关系。',
        '改變兩條直角邊的長度，觀察三個正方形的面積有什麼關係。',
        'Change the two legs. How are the areas of the three squares related?',
        '直角をはさむ 2 辺の長さを変えて、3 つの正方形の面積の関係を調べよう。',
      ),
    },
    ladder,
    path,
  }
}
const samples = (Object.keys(languages) as Locale[]).map(examples)
export function proofSheet(locale: Locale = 'zh-CN'): Sheet {
  const { title, body } = examples(locale).proof
  return { ...newSheet(title, body), kind: 'proof' }
}
export const exerciseSheet = (d: Draft): Sheet => ({
  ...newSheet(d.title, d.question),
  kind: 'exercise',
  exercise: d,
})
export function demo(locale: Locale = 'zh-CN'): Lesson {
  const { title, ladder, path } = examples(locale)
  return {
    title,
    pages: [
      proofSheet(locale),
      { sketch: 'ladder', ...exerciseSheet(ladder) },
      { sketch: 'path', ...exerciseSheet(path) },
    ],
  }
}

// Older files have no language marker. Only replace complete, unedited demo text.
// Preserve IDs, strokes, geometry, user edits and all reviewed custom questions.
export function localizeLesson(book: Lesson, locale: Locale): Lesson {
  const target = examples(locale)
  const pages = book.pages.map((page) => {
    if (
      page.kind === 'proof' &&
      samples.some(({ proof }) => page.title === proof.title && page.body === proof.body)
    ) {
      return { ...page, ...target.proof }
    }
    const { exercise, sketch } = page
    if (!sketch || !exercise) return page
    const original = samples.some((sample) => {
      const q = sample[sketch]
      return (
        page.title === q.title &&
        page.body === q.question &&
        exercise.answer === q.answer &&
        exercise.explanation === q.explanation &&
        exercise.level === q.level
      )
    })
    if (!original) return page
    const q = target[sketch]
    return { ...page, title: q.title, body: q.question, exercise: { ...q } }
  })
  const title = samples.some((s) => s.title === book.title) ? target.title : book.title
  return { title, pages }
}

const format = 'lino-class/1'
export const serialize = (lesson: Lesson) => JSON.stringify({ format, lesson })
const numeric = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
function check(condition: unknown): asserts condition {
  if (!condition) throw Error('课件格式不正确或包含不支持的内容。')
}
function field(x: unknown, max: number, empty = false): string {
  check(typeof x === 'string' && x.length <= max && (empty || x.trim()))
  return x
}
export function deserialize(input: string): Lesson {
  const { format: version, lesson: l } = JSON.parse(input)
  check(version === format && l && Array.isArray(l.pages) && l.pages.length > 0 && l.pages.length <= 150)
  let budget = 0
  const pages = l.pages.map((s: Sheet) => {
    check(['proof', 'exercise', 'note'].includes(s.kind))
    check([s.a, s.b].every((x) => Number.isInteger(x) && x >= 2 && x <= 8))
    const sheet = newSheet(field(s.title, 80), field(s.body, 2400, true))
    sheet.kind = s.kind
    sheet.a = s.a
    sheet.b = s.b
    if (s.kind === 'exercise') {
      if (s.sketch === 'ladder' || s.sketch === 'path') sheet.sketch = s.sketch
      const q = s.exercise
      check(q && ['基础', '变式', '挑战'].includes(q.level))
      sheet.exercise = {
        title: sheet.title,
        question: field(s.body, 2400),
        level: q.level,
        answer: field(q.answer, 1800),
        explanation: field(q.explanation, 3200),
      }
    }
    if (s.picture && s.kind === 'note') {
      const { x, y, w, h, src } = s.picture
      check(
        [x, y, w, h].every((n) => numeric(n) && n >= 0) &&
          w >= 1 &&
          h >= 1 &&
          x + w < 1081 &&
          y + h < 721,
      )
      // Match the embedded file signature as well as the advertised MIME type.
      check(
        typeof src === 'string' &&
          /^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/)[A-Za-z0-9+/]+={0,2}$/.test(src) &&
          (src.length - src.indexOf(',') - 1) % 4 === 0,
      )
      sheet.picture = { x, y, w, h, src }
    }
    check(Array.isArray(s.strokes) && s.strokes.length < 5000)
    sheet.strokes = s.strokes.map((v: Stroke) => {
      check(
        numeric(v.width) &&
          v.width > 0 &&
          v.width <= 60 &&
          typeof v.color === 'string' &&
          /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v.color),
      )
      check(Array.isArray(v.points) && v.points.length > 0 && (budget += v.points.length) < 500000)
      check(
        v.points.every(
          (p) => Array.isArray(p) && p.length === 2 && p.every((n) => numeric(n) && Math.abs(n) < 5000),
        ),
      )
      return { id: crypto.randomUUID(), width: v.width, color: v.color, points: v.points }
    })
    return sheet
  })
  return { title: field(l.title, 72), pages }
}

// One browser-local notebook. Only explicit project data is serialised.
let dbPromise: Promise<IDBDatabase> | undefined
function openDb() {
  return (dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('lino-class', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('books')
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  }))
}
export async function readBook(): Promise<Lesson | undefined> {
  const db = await openDb()
  const data = await new Promise<string | undefined>((resolve, reject) => {
    const r = db.transaction('books').objectStore('books').get('current')
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
  return data ? deserialize(data) : undefined
}
export async function saveBook(book: Lesson) {
  const db = await openDb()
  return new Promise<void>((resolve, reject) => {
    const t = db.transaction('books', 'readwrite')
    t.objectStore('books').put(serialize(book), 'current')
    t.oncomplete = () => resolve()
    t.onabort = () => reject(t.error)
  })
}

export function download(data: string, name: string) {
  const a = document.createElement('a')
  const url = data.startsWith('data:image/')
    ? data
    : URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  a.download = name.replace(/[\\/:*?"<>|]/g, '_')
  a.href = url
  a.click()
  if (url.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(url), 30000)
}
async function imageFrom(url: string) {
  const im = new Image()
  im.src = url
  await im.decode()
  return im
}
export async function pictureFrom(file: File, locale: Locale = 'zh-CN') {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024)
    throw Error(
      tr(
        locale,
        '请选择 12 MB 以内的 PNG、JPEG 或 WebP 图片。',
        '請選擇 12 MB 以內的 PNG、JPEG 或 WebP 圖片。',
        'Choose a PNG, JPEG or WebP image up to 12 MB.',
        '12 MB 以下の PNG、JPEG、WebP 画像を選んでください。',
      ),
    )
  const url = URL.createObjectURL(file)
  try {
    const im = await imageFrom(url)
    const canvas = document.createElement('canvas')
    const k = Math.min(1, 1800 / Math.max(im.width, im.height))
    canvas.width = Math.max(1, Math.round(im.width * k))
    canvas.height = Math.max(1, Math.round(im.height * k))
    const g = canvas.getContext('2d')!
    g.fillStyle = 'white'
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.drawImage(im, 0, 0, canvas.width, canvas.height)
    const scale = Math.min(940 / im.width, 510 / im.height)
    const w = Math.max(1, Math.round(im.width * scale)),
      h = Math.max(1, Math.round(im.height * scale))
    return { src: canvas.toDataURL('image/jpeg', 0.93), x: (1080 - w) / 2, y: 151 + (510 - h) / 2, w, h }
  } finally {
    URL.revokeObjectURL(url)
  }
}
export async function snapshot(svg: SVGSVGElement, crop: Box = { x: 0, y: 0, w: 1080, h: 720 }) {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.querySelectorAll('[data-ui]').forEach((x) => x.remove())
  const { x, y, w, h } = crop
  clone.setAttribute('viewBox', [x, y, w, h].join(' '))
  clone.setAttribute('width', String(Math.round(w * 2)))
  clone.setAttribute('height', String(Math.round(h * 2)))
  clone.removeAttribute('class')
  await embedBoardFonts(clone, parseLocale(svg.getAttribute('lang')) ?? 'zh-CN')
  const serialized = new XMLSerializer().serializeToString(clone)
  const url = URL.createObjectURL(new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const im = await imageFrom(url)
    const canvas = document.createElement('canvas')
    canvas.width = im.width
    canvas.height = im.height
    const g = canvas.getContext('2d')!
    g.fillStyle = 'white'
    g.fillRect(0, 0, im.width, im.height)
    g.drawImage(im, 0, 0)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}
