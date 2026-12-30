import { levelLabel, tr, type Locale } from './i18n.ts'
import { questionMessage as message } from './questionMessages.ts'

export type Level = '基础' | '变式' | '挑战'
export type Draft = {
  title: string
  question: string
  answer: string
  explanation: string
  level: Level
}
export type Connection = { base: string; model: string; key: string }
type Prompt = { context: string; instruction: string; level: Level; image?: string }

export function connectionError(c: Connection, locale: Locale = 'zh-CN'): string {
  const base = c.base.trim()
  if (!/^https:\/\/[^/]/i.test(base) || /[?#@\\\s]/.test(base)) {
    return message(locale, 'base')
  }
  try {
    const url = new URL(base)
    if (/\/(?:chat\/completions|models)\/*$/i.test(url.pathname)) {
      return message(locale, 'endpoint')
    }
  } catch {
    return message(locale, 'invalidUrl')
  }
  if (!c.model.trim() || /\s/.test(c.model.trim())) return message(locale, 'model')
  if (!/^[!-~]+$/.test(c.key.trim())) return message(locale, 'key')
  return ''
}

class QuestionError extends Error {}

function messagesFor(input: Prompt, locale: Locale) {
  const { instruction, context, level, image } = input
  if (!isLevel(level)) throw new QuestionError(message(locale, 'level'))
  if (!context.trim() && !instruction.trim() && !image)
    throw new QuestionError(message(locale, 'material'))
  if (
    image &&
    (!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(image) ||
      (image.length - 'data:image/png;base64,'.length) % 4 !== 0)
  ) {
    throw new QuestionError(message(locale, 'png'))
  }
  const text = JSON.stringify({ level: levelLabel(level, locale), instruction, context })
  const content = image
    ? [
        { type: 'text', text },
        { type: 'image_url', image_url: { url: image } },
      ]
    : text
  return [
    { role: 'system', content: message(locale, 'system') },
    { role: 'user', content },
  ]
}

function parseDraft(body: unknown, level: Level, locale: Locale): Draft {
  const invalid = new QuestionError(message(locale, 'incomplete'))
  const result = body as { choices?: { message?: { content?: unknown }; finish_reason?: string }[] }
  const choice = Array.isArray(result?.choices) ? result.choices[0] : undefined
  const content: unknown = choice?.message?.content
  if (choice?.finish_reason === 'length' || typeof content !== 'string' || content.length > 60_000)
    throw invalid
  // Some compatible models still wrap a single JSON object in a Markdown fence.
  let text = content.trim()
  if (text.startsWith('```') && text.endsWith('```')) {
    text = text.slice(3, -3).replace(/^json/i, '')
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw invalid
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw invalid
  const fields = parsed as Record<string, unknown>
  // Only the localized label leaves the browser. Store the original level for lesson compatibility.
  if ('level' in fields && fields.level !== levelLabel(level, locale)) throw invalid
  function field(name: string, limit: number) {
    const value = fields[name]
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      value.length > limit ||
      /<\/?(?:script|style|iframe|img|object|embed|svg)\b|\x00|```/i.test(value)
    )
      throw invalid
    return value.trim()
  }
  return {
    title: field('title', 72),
    question: field('question', 2400),
    answer: field('answer', 1800),
    explanation: field('explanation', 3200),
    level,
  }
}

function serviceError(status: number, image: boolean, locale: Locale): QuestionError {
  if (status === 401 || status === 403) return new QuestionError(message(locale, 'permission'))
  if (status === 429) return new QuestionError(message(locale, 'quota'))
  if (status === 404) return new QuestionError(message(locale, 'missing'))
  if (status >= 500) return new QuestionError(message(locale, 'unavailable'))
  return new QuestionError(message(locale, image ? 'imageRejected' : 'chatRejected'))
}

export async function askAI(
  connection: Connection,
  input: Prompt,
  signal?: AbortSignal,
  locale: Locale = 'zh-CN',
): Promise<Draft> {
  const problem = connectionError(connection, locale)
  if (problem) throw new QuestionError(problem)
  const cancelled = () => new DOMException(message(locale, 'cancelled'), 'AbortError')
  if (signal?.aborted) throw cancelled()
  const messages = messagesFor(input, locale)
  const endpoint = connection.base.trim().replace(/\/+$/, '') + '/chat/completions'
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, 45_000)
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${connection.key.trim()}`,
      },
      body: JSON.stringify({
        model: connection.model.trim(),
        messages,
        response_format: { type: 'json_object' },
        stream: false,
      }),
    })
    if (!response.ok) throw serviceError(response.status, Boolean(input.image), locale)
    const body: unknown = await response.json().catch(() => null)
    controller.signal.throwIfAborted()
    return parseDraft(body, input.level, locale)
  } catch (error) {
    // Never surface transport errors, request URLs, abort reasons or upstream bodies.
    if (signal?.aborted) throw cancelled()
    if (controller.signal.aborted) throw new QuestionError(message(locale, 'timeout'))
    if (error instanceof QuestionError) throw error
    throw new QuestionError(message(locale, 'connection'))
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

// Write multiplier × √n / denominator exactly, including irrational altitudes.
function radical(n: number, multiplier = 1, denominator = 1): string {
  for (let p = 2; p * p <= n; p++) {
    while (n % (p * p) === 0) {
      n /= p * p
      multiplier *= p
    }
  }
  let a = multiplier
  let b = denominator
  while (b) [a, b] = [b, a % b]
  const coefficient = multiplier / a
  const divisor = denominator / a
  const numerator = n === 1 ? String(coefficient) : `${coefficient === 1 ? '' : coefficient}√${n}`
  return divisor === 1 ? numerator : `${numerator}/${divisor}`
}

function isLevel(level: unknown): level is Level {
  return level === '基础' || level === '变式' || level === '挑战'
}

type Wording = [title: string, question: string, explanation: string]

export function localQuestion(
  a: number,
  b: number,
  level: Level,
  index: number,
  locale: Locale = 'zh-CN',
): Draft {
  if (![a, b].every((v) => Number.isInteger(v) && v >= 2 && v <= 8)) {
    throw new RangeError(message(locale, 'sides'))
  }
  if (!isLevel(level) || !Number.isSafeInteger(index) || index < 0) {
    throw new RangeError(message(locale, 'index'))
  }
  // Keep a five-question set on the same diagram, then cycle through all 49 pairs.
  const round = Math.floor(index / 5) % 49
  const x = 2 + ((a - 2 + (round % 7)) % 7)
  const y = 2 + ((b - 2 + Math.floor(round / 7)) % 7)
  const n = x * x + y * y
  const c = radical(n)
  const sum = `${x}² + ${y}² = ${n}`
  const triangle = tr(
    locale,
    `在直角三角形 ABC 中，∠C = 90°，AC = ${x} 厘米，BC = ${y} 厘米。`,
    `在直角三角形 ABC 中，∠C = 90°，AC = ${x} 公分，BC = ${y} 公分。`,
    `In right triangle ABC, ∠C = 90°, AC = ${x} cm and BC = ${y} cm. `,
    `直角三角形 ABC で、∠C = 90°、AC = ${x} cm、BC = ${y} cm です。`,
  )
  const cm = tr(locale, '厘米', '公分', 'cm', 'cm')
  const dm = tr(locale, '分米', '分米', 'dm', 'dm')
  const m = tr(locale, '米', '公尺', 'm', 'm')
  const area = tr(locale, '平方厘米', '平方公分', 'cm²', 'cm²')
  // Each problem has one exact solution shared by all four translations.
  function draft(answer: string, zh: Wording, hant: Wording, en: Wording, ja: Wording): Draft {
    const [title, question, explanation] = tr(locale, zh, hant, en, ja)
    return { title, question, answer, explanation, level }
  }
  const task = index % 5
  if (level === '基础') {
    switch (task) {
      case 0:
        return draft(
          `${c} ${cm}`,
          [
            '求斜边的长',
            triangle + '求斜边 AB 的长。',
            `由勾股定理，AB² = AC² + BC² = ${sum}。边长取正值，所以 AB = ${c} 厘米。`,
          ],
          [
            '求斜邊長',
            triangle + '求斜邊 AB 的長度。',
            `由畢氏定理可得 AB² = AC² + BC² = ${sum}。邊長取正值，所以 AB = ${c} 公分。`,
          ],
          [
            'Find the hypotenuse',
            triangle + 'How long is the hypotenuse AB?',
            `By the Pythagorean theorem, AB² = AC² + BC² = ${sum}. Lengths are positive, so AB = ${c} cm.`,
          ],
          [
            '斜辺の長さ',
            triangle + '斜辺 AB の長さを求めましょう。',
            `三平方の定理より、AB² = AC² + BC² = ${sum}。辺の長さは正なので、AB = ${c} cm です。`,
          ],
        )
      case 1:
        return draft(
          `${c} ${dm}`,
          [
            '相框的对角线',
            `矩形相框的内框相邻两边分别长 ${x} 分米和 ${y} 分米。内框的对角线长多少分米？`,
            `对角线把矩形分成两个直角三角形。对角线长的平方为 ${sum}，因此长 ${c} 分米。`,
          ],
          [
            '相框的對角線',
            `長方形相框的內框有兩條相鄰的邊，分別長 ${x} 分米和 ${y} 分米。內框的對角線長幾分米？`,
            `對角線把長方形分成兩個直角三角形。對角線長度的平方為 ${sum}，所以長度是 ${c} 分米。`,
          ],
          [
            'A picture frame',
            `The opening of a picture frame is a rectangle measuring ${x} dm by ${y} dm. How long is its diagonal?`,
            `The diagonal splits the rectangle into two right triangles. Its length squared is ${sum}, so it measures ${c} dm.`,
          ],
          [
            '額縁の対角線',
            `額縁の内側は、隣り合う 2 辺の長さが ${x} dm と ${y} dm の長方形です。内側の対角線は何 dm ですか。`,
            `対角線で長方形を 2 つの直角三角形に分けます。対角線の長さの 2 乗は ${sum} なので、長さは ${c} dm です。`,
          ],
        )
      case 2:
        return draft(
          `${n} ${area}`,
          [
            '斜边上的正方形',
            triangle + '以 AB 为边向外作正方形，求它的面积。',
            `正方形的面积就是 AB²。由勾股定理，AB² = ${sum}，无需开平方。`,
          ],
          [
            '斜邊上的正方形',
            triangle + '以 AB 為邊向外作正方形，求這個正方形的面積。',
            `正方形的面積就是 AB²。由畢氏定理可得 AB² = ${sum}，不必再開平方根。`,
          ],
          [
            'A square on the hypotenuse',
            triangle + 'Draw a square outside the triangle with AB as one side. Find its area.',
            `The area is AB². By the Pythagorean theorem, AB² = ${sum}. This gives the area directly, so no square root is needed.`,
          ],
          [
            '斜辺を 1 辺とする正方形',
            triangle + '三角形の外側に AB を 1 辺とする正方形をつくります。その面積を求めましょう。',
            `正方形の面積は AB² です。三平方の定理より AB² = ${sum}。面積を求めるので、平方根をとる必要はありません。`,
          ],
        )
      case 3: {
        const distance = radical(n, 10)
        const squared = `${10 * x}² + ${10 * y}² = ${100 * n}`
        return draft(
          `${distance} ${m}`,
          [
            '校园地图',
            `从校门向东走 ${x * 10} 米，再向北走 ${y * 10} 米到达图书馆。校门到图书馆的直线距离是多少？`,
            `两段路互相垂直。直线距离的平方为 ${squared}，所以距离为 ${distance} 米。`,
          ],
          [
            '校園地圖',
            `從校門往東走 ${x * 10} 公尺，再往北走 ${y * 10} 公尺就到圖書館。校門到圖書館的直線距離是多少？`,
            `兩段路互相垂直。直線距離的平方為 ${squared}，所以距離是 ${distance} 公尺。`,
          ],
          [
            'The school map',
            `From the school gate, walk ${x * 10} m east and then ${y * 10} m north to reach the library. What is the straight-line distance from the gate to the library?`,
            `The two paths meet at a right angle. The straight-line distance squared is ${squared}, so the distance is ${distance} m.`,
          ],
          [
            '学校の地図',
            `校門から東に ${x * 10} m、そこから北に ${y * 10} m 歩くと図書館に着きます。校門から図書館までの直線距離は何 m ですか。`,
            `東と北の方向は直角をなします。直線距離の 2 乗は ${squared} なので、距離は ${distance} m です。`,
          ],
        )
      }
      default: {
        const both = radical(n, 2)
        const total = `2 × (${c}) = ${both}`
        return draft(
          `${both} ${m}`,
          [
            '两条对角线',
            `矩形的两条邻边长分别为 ${x} 米、${y} 米。沿两条对角线各拉一根绳子，不计打结，绳子共长多少米？`,
            `一条对角线长的平方为 ${sum}。两条对角线等长，总长为 ${total} 米。`,
          ],
          [
            '兩條對角線',
            `長方形的兩條鄰邊分別長 ${x} 公尺和 ${y} 公尺。沿著兩條對角線各拉一條繩子。忽略打結所需的長度，共需幾公尺的繩子？`,
            `一條對角線長度的平方為 ${sum}。兩條對角線等長，總長為 ${total} 公尺。`,
          ],
          [
            'Two diagonal ropes',
            `A rectangle measures ${x} m by ${y} m. A rope stretches along each diagonal. How much rope is needed in total? Ignore any extra length for knots.`,
            `The square of one diagonal’s length is ${sum}. The diagonals are equal, so the total length is ${total} m.`,
          ],
          [
            '対角線に張るロープ',
            `隣り合う 2 辺が ${x} m と ${y} m の長方形で、2 本の対角線に沿ってロープを張ります。結び目の分を除いて、全部で何 m 必要ですか。`,
            `対角線の長さの 2 乗は ${sum}。長方形の対角線は等しいので、合計は ${total} m です。`,
          ],
        )
      }
    }
  }
  if (level === '变式') {
    switch (task) {
      case 0: {
        const difference = `AB² − AC² = ${n} − ${x * x} = ${y * y}`
        return draft(
          `${y} ${cm}`,
          [
            '反求直角边',
            `在直角三角形 ABC 中，∠C = 90°，AB = ${c} 厘米，AC = ${x} 厘米。求 BC 的长。`,
            `AB 是斜边。BC² = ${difference}，因此 BC = ${y} 厘米。`,
          ],
          [
            '求另一股的長度',
            `在直角三角形 ABC 中，∠C = 90°，AB = ${c} 公分，AC = ${x} 公分。求 BC 的長度。`,
            `AB 是斜邊。BC² = ${difference}，所以 BC = ${y} 公分。`,
          ],
          [
            'Find the missing leg',
            `In right triangle ABC, ∠C = 90°, AB = ${c} cm and AC = ${x} cm. How long is BC?`,
            `AB is the hypotenuse. BC² = ${difference}, so BC = ${y} cm.`,
          ],
          [
            '残りの辺の長さ',
            `直角三角形 ABC で、∠C = 90°、AB = ${c} cm、AC = ${x} cm です。BC の長さを求めましょう。`,
            `斜辺は AB です。BC² = ${difference} なので、BC = ${y} cm です。`,
          ],
        )
      }
      case 1: {
        const saving = Number.isInteger(Math.sqrt(n)) ? String(x + y - Math.sqrt(n)) : `${x + y} − ${c}`
        return draft(
          `${saving} ${m}`,
          [
            '穿过广场的近路',
            `矩形广场相邻两边长 ${x} 米和 ${y} 米。从一个顶点到对角顶点，沿对角线走比沿两条边走少走多少米？`,
            `沿两边走 ${x + y} 米。对角线长的平方为 ${sum}，直走 ${c} 米。两条路线相差 ${saving} 米。`,
          ],
          [
            '穿過廣場的捷徑',
            `長方形廣場的兩條鄰邊分別長 ${x} 公尺和 ${y} 公尺。從一個角走到對角，沿對角線走比沿兩條邊走少幾公尺？`,
            `沿兩條邊走共 ${x + y} 公尺。對角線長度的平方為 ${sum}，直走只需 ${c} 公尺，少走了 ${saving} 公尺。`,
          ],
          [
            'A shortcut across a plaza',
            `A rectangular plaza measures ${x} m by ${y} m. To reach the opposite corner, how much shorter is the diagonal route than walking along two sides?`,
            `The two sides total ${x + y} m. The diagonal’s length squared is ${sum}, so it is ${c} m long. The shortcut saves ${saving} m.`,
          ],
          [
            '広場を横切る近道',
            `隣り合う 2 辺が ${x} m と ${y} m の長方形の広場があります。一つの角から向かいの角まで、対角線を歩くと 2 辺に沿って歩くより何 m 短くなりますか。`,
            `2 辺の長さの和は ${x + y} m です。対角線の長さの 2 乗は ${sum} なので、対角線は ${c} m です。差は ${saving} m です。`,
          ],
        )
      }
      case 2: {
        const longest = Math.ceil(Math.sqrt(n))
        const right = longest * longest === n
        const square = `${longest}² = ${longest * longest}`
        const answer = right
          ? tr(locale, '是直角三角形。', '是直角三角形。', 'Yes, it is a right triangle.', '直角三角形です。')
          : tr(locale, '不是直角三角形。', '不是直角三角形。', 'No, it is not a right triangle.', '直角三角形ではありません。')
        return draft(
          answer,
          [
            '木条能拼出直角吗',
            `三根木条的长度分别为 ${x}、${y}、${longest} 分米。首尾相接拼成三角形，它是直角三角形吗？说明理由。`,
            `最长边为 ${longest} 分米。${sum}，${square}。` +
              (right ? '两者相等，由勾股定理的逆定理可知有一个直角。' : '两者不相等，不满足直角三角形的边长关系。'),
          ],
          [
            '木條能拼出直角嗎？',
            `三根木條分別長 ${x}、${y}、${longest} 分米。將它們首尾相接拼成三角形，會是直角三角形嗎？請說明理由。`,
            `最長邊為 ${longest} 分米。${sum}，${square}。` +
              (right ? '兩者相等，依畢氏定理的逆定理可知有一個直角。' : '兩者不相等，三邊長不符合畢氏定理。'),
          ],
          [
            'Do the sticks form a right angle?',
            `Three sticks measuring ${x} dm, ${y} dm and ${longest} dm are joined end to end to form a triangle. Is it a right triangle? Explain.`,
            `The longest side is ${longest} dm. Compare ${sum} with ${square}. ` +
              (right ? 'The values agree, so the converse of the Pythagorean theorem guarantees a right angle.' : 'The values differ, so the triangle fails the Pythagorean test.'),
          ],
          [
            '直角ができるかな',
            `長さが ${x} dm、${y} dm、${longest} dm の 3 本の棒の端をつないで三角形をつくります。直角三角形になりますか。理由も説明しましょう。`,
            `最も長い辺は ${longest} dm です。${sum}、${square}。` +
              (right ? '両者が等しいので、三平方の定理の逆より直角三角形です。' : '両者が等しくないので、三平方の定理を満たしません。'),
          ],
        )
      }
      case 3: {
        const perimeter = radical(n, 4)
        const total = `4 × (${c}) = ${perimeter}`
        return draft(
          `${perimeter} ${cm}`,
          [
            '菱形的周长',
            `菱形的两条对角线长分别为 ${2 * x} 厘米和 ${2 * y} 厘米，求菱形的周长。`,
            `菱形的对角线互相垂直平分。边长的平方为 ${sum}，所以周长为 ${total} 厘米。`,
          ],
          [
            '菱形的周長',
            `菱形的兩條對角線分別長 ${2 * x} 公分和 ${2 * y} 公分，求菱形的周長。`,
            `菱形的兩條對角線互相垂直平分。邊長的平方為 ${sum}，所以周長為 ${total} 公分。`,
          ],
          [
            'Perimeter of a rhombus',
            `The diagonals of a rhombus measure ${2 * x} cm and ${2 * y} cm. Find its perimeter.`,
            `The diagonals bisect each other at right angles. The side length squared is ${sum}, so the perimeter is ${total} cm.`,
          ],
          [
            'ひし形の周の長さ',
            `ひし形の 2 本の対角線の長さは ${2 * x} cm と ${2 * y} cm です。周の長さを求めましょう。`,
            `対角線はそれぞれの中点で垂直に交わります。1 辺の長さの 2 乗は ${sum} なので、周の長さは ${total} cm です。`,
          ],
        )
      }
      default: {
        const difference = `${n} − ${y * y} = ${x * x}`
        return draft(
          `${x} ${cm}`,
          [
            '第三个正方形的边长',
            `在直角三角形的三条边上分别向外作正方形。最大的正方形面积为 ${n} 平方厘米，另一个面积为 ${y * y} 平方厘米。第三个正方形的边长是多少？`,
            `斜边上的正方形最大。第三个正方形的面积为 ${difference} 平方厘米，所以边长为 ${x} 厘米。`,
          ],
          [
            '第三個正方形的邊長',
            `以直角三角形的三邊分別向外作正方形。最大的正方形面積為 ${n} 平方公分，另一個的面積為 ${y * y} 平方公分。第三個正方形的邊長是多少？`,
            `斜邊上的正方形最大。第三個正方形的面積為 ${difference} 平方公分，所以邊長是 ${x} 公分。`,
          ],
          [
            'The third square',
            `Draw a square on each side of a right triangle, outside the triangle. The largest has area ${n} cm² and another has area ${y * y} cm². What is the side length of the third square?`,
            `The largest square lies on the hypotenuse. The third square has area ${difference} cm², so its side length is ${x} cm.`,
          ],
          [
            '残りの正方形の 1 辺',
            `直角三角形の各辺を 1 辺とする正方形を外側につくります。最大の正方形の面積は ${n} cm²、別の 1 つは ${y * y} cm² です。残りの正方形の 1 辺の長さは何 cm ですか。`,
            `斜辺を使った正方形が最大です。残りの正方形の面積は ${difference} cm² なので、1 辺の長さは ${x} cm です。`,
          ],
        )
      }
    }
  }
  switch (task) {
    case 0: {
      const height = radical(n, x * y, n)
      const product = `AB × CD = AC × BC = ${x * y}`
      const result = `CD = ${x * y} ÷ (${c}) = ${height}`
      return draft(
        `${height} ${cm}`,
        [
          '斜边上的高',
          triangle + '过 C 作 CD ⟂ AB，垂足为 D。求 CD 的长。',
          `AB² = ${sum}。用两组底和高表示面积，得 ${product}。所以 ${result} 厘米。`,
        ],
        [
          '斜邊上的高',
          triangle + '從 C 向 AB 作垂線，垂足為 D。求 CD 的長度。',
          `AB² = ${sum}。以兩組底和高表示同一個三角形的面積，可得 ${product}。所以 ${result} 公分。`,
        ],
        [
          'Altitude to the hypotenuse',
          triangle + 'Draw CD perpendicular to AB, with D on AB. Find the length of CD.',
          `AB² = ${sum}. Use AB and AC as alternate bases. Equating twice its area gives ${product}. Thus ${result} cm.`,
        ],
        [
          '斜辺を底辺とするときの高さ',
          triangle + 'C から AB に垂線を引き、交点を D とします。CD の長さを求めましょう。',
          `AB² = ${sum}。底辺を AB とする場合と AC とする場合で面積を比べると、${product}。したがって ${result} cm です。`,
        ],
      )
    }
    case 1: {
      const difference = `${n} − ${x * x} = ${y * y}`
      const result = `${2 * x} × ${y} ÷ 2 = ${x * y}`
      return draft(
        `${x * y} ${area}`,
        [
          '等腰三角形的面积',
          `等腰三角形的两腰各长 ${c} 厘米，底边长 ${2 * x} 厘米。求这个三角形的面积。`,
          `底边上的高将底边平分。高的平方为 ${difference}，高为 ${y} 厘米。面积为 ${result} 平方厘米。`,
        ],
        [
          '等腰三角形的面積',
          `等腰三角形的兩腰各長 ${c} 公分，底邊長 ${2 * x} 公分。求這個三角形的面積。`,
          `底邊上的高將底邊平分。高的平方為 ${difference}，所以高為 ${y} 公分。面積為 ${result} 平方公分。`,
        ],
        [
          'Area of an isosceles triangle',
          `An isosceles triangle has two equal sides of length ${c} cm and a base of length ${2 * x} cm. Find its area.`,
          `The altitude bisects the base. Its length squared is ${difference}, so the height is ${y} cm. The area is ${result} cm².`,
        ],
        [
          '二等辺三角形の面積',
          `二等辺三角形で、等しい 2 辺の長さはそれぞれ ${c} cm、底辺は ${2 * x} cm です。面積を求めましょう。`,
          `頂角の頂点から底辺に下ろした垂線は底辺を二等分します。高さの 2 乗は ${difference} なので、高さは ${y} cm です。面積は ${result} cm² です。`,
        ],
      )
    }
    case 2: {
      const identity = `u² + v² = (u + v)² − 2uv = ${x + y}² − ${2 * x * y} = ${n}`
      return draft(
        `${c} ${cm}`,
        [
          '从面积推算斜边',
          `一个直角三角形的两条直角边之和为 ${x + y} 厘米，面积为 ${(x * y) / 2} 平方厘米。求斜边的长。`,
          `设两条直角边长为 u、v，则 uv = ${x * y}。斜边长的平方为 ${identity}。所以斜边长 ${c} 厘米。`,
        ],
        [
          '由面積求斜邊長',
          `一個直角三角形的兩股長度之和為 ${x + y} 公分，面積為 ${(x * y) / 2} 平方公分。求斜邊長。`,
          `設兩股的長度為 u、v，則 uv = ${x * y}。斜邊長的平方為 ${identity}，所以斜邊長 ${c} 公分。`,
        ],
        [
          'From area to hypotenuse',
          `The legs of a right triangle have a combined length of ${x + y} cm. Its area is ${(x * y) / 2} cm². How long is the hypotenuse?`,
          `Let u and v be the leg lengths. Their product is twice the area, so uv = ${x * y}. The squared hypotenuse is ${identity}. Its length is ${c} cm.`,
        ],
        [
          '面積から斜辺の長さを求める',
          `直角三角形で、直角をはさむ 2 辺の長さの和は ${x + y} cm、面積は ${(x * y) / 2} cm² です。斜辺の長さを求めましょう。`,
          `直角をはさむ 2 辺の長さを u、v とすると、面積の 2 倍は uv = ${x * y}。斜辺の長さの 2 乗は ${identity} なので、斜辺の長さは ${c} cm です。`,
        ],
      )
    }
    case 3: {
      const side = radical(n, 1, 2)
      const perimeter = radical(n, 2)
      return draft(
        `${perimeter} ${cm}`,
        [
          '矩形里的中点四边形',
          `矩形的两条邻边分别长 ${x} 厘米和 ${y} 厘米。依次连接四边中点，所得四边形的周长是多少？`,
          `每条新边都是直角边长为 ${x / 2}、${y / 2} 厘米的直角三角形的斜边，长为 ${side} 厘米。四边等长，周长为 ${perimeter} 厘米。`,
        ],
        [
          '連接長方形各邊的中點',
          `長方形的兩條鄰邊分別長 ${x} 公分和 ${y} 公分。依序連接四邊的中點，所得到的四邊形周長是多少？`,
          `每條新邊都是直角三角形的斜邊，兩股長 ${x / 2} 公分和 ${y / 2} 公分。由畢氏定理可得每邊長 ${side} 公分，周長為 ${perimeter} 公分。`,
        ],
        [
          'Joining the midpoints',
          `A rectangle measures ${x} cm by ${y} cm. Join the midpoints of its four sides in order. Find the perimeter of the new quadrilateral.`,
          `Each new side is the hypotenuse of a right triangle with legs ${x / 2} cm and ${y / 2} cm. Each measures ${side} cm, so the four sides total ${perimeter} cm.`,
        ],
        [
          '長方形の各辺の中点を結ぶ',
          `隣り合う 2 辺の長さが ${x} cm と ${y} cm の長方形があります。各辺の中点を順に結んでできる四角形の周の長さを求めましょう。`,
          `新しい四角形の各辺は、直角をはさむ 2 辺が ${x / 2} cm と ${y / 2} cm の直角三角形の斜辺です。各辺は ${side} cm なので、周の長さは ${perimeter} cm です。`,
        ],
      )
    }
    default: {
      const squared = (x + y) ** 2 + x ** 2
      const distance = radical(squared)
      const result = `A′B² = ${x + y}² + ${x}² = ${squared}`
      return draft(
        `${distance} ${m}`,
        [
          '到河边再返回',
          `A、B 在一条笔直河岸的同侧，距河岸分别为 ${x} 米和 ${y} 米，两个垂足相距 ${x} 米。从 A 到河岸任意一点 P，再走到 B，最短路程是多少？`,
          `作 A 关于河岸的对称点 A′，则 AP = A′P。取 P 为 A′B 与河岸的交点，两段路程之和最小。${result}，最短路程为 ${distance} 米。`,
        ],
        [
          '經過河岸的最短路線',
          `A、B 在筆直河岸的同一側，離河岸分別為 ${x} 公尺和 ${y} 公尺，兩垂足相距 ${x} 公尺。從 A 走到河岸上一點 P，再走到 B，最短路程是多少？`,
          `以河岸為對稱軸，作出 A 的對稱點 A′，則 AP = A′P。取 P 為 A′B 與河岸的交點，路程最短。${result}，所以最短路程為 ${distance} 公尺。`,
        ],
        [
          'A stop at the river',
          `A and B lie on the same side of a straight riverbank, ${x} m and ${y} m from it. Their nearest points on the bank are ${x} m apart. What is the shortest route from A to B via any point P on the bank?`,
          `Reflect A across the bank to A′. Then AP = A′P. Choose P where the segment A′B meets the bank so the reflected path is straight. ${result}, so the shortest distance is ${distance} m.`,
        ],
        [
          '川岸を経由する最短経路',
          `まっすぐな川岸の同じ側に A、B があり、川岸までの距離はそれぞれ ${x} m、${y} m です。各点から川岸に下ろした垂線の足は ${x} m 離れています。A から川岸の点 P を経て B に行く最短距離は何 m ですか。`,
          `川岸を対称の軸として A を A′ に移すと AP = A′P です。線分 A′B と川岸の交点を P にすると最短です。${result} より、最短距離は ${distance} m です。`,
        ],
      )
    }
  }
}
