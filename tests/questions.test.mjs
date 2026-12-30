import assert from 'node:assert/strict'
import test from 'node:test'
import { askAI, connectionError, localQuestion } from '../src/questions.ts'

const levels = ['基础', '变式', '挑战']
const connection = {
  base: 'https://class.example.test/v1/',
  model: 'school/math-1',
  key: 'sample-token',
}
const prompt = { context: '八年级数学，勾股定理', instruction: '请出一道求斜边的题', level: '基础' }
const draft = localQuestion(3, 4, '基础', 0)
const png =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const completion = (content, reason = 'stop') =>
  Response.json({
    choices: [{ finish_reason: reason, message: { role: 'assistant', content } }],
  })

test('first question uses the selected triangle and answers remain exact', () => {
  assert.match(draft.question, /AC = 3 厘米，BC = 4 厘米/)
  assert.equal(draft.answer, '5 厘米')
  assert.equal(localQuestion(3, 4, '变式', 0).answer, '4 厘米')
  assert.equal(localQuestion(3, 4, '挑战', 0).answer, '12/5 厘米')
  assert.equal(localQuestion(6, 6, '基础', 0).answer, '6√2 厘米')
  assert.equal(localQuestion(2, 3, '挑战', 0).answer, '6√13/13 厘米')
  assert.equal(localQuestion(8, 8, '挑战', 0).answer, '4√2 厘米')
  assert.equal(localQuestion(3, 5, '挑战', 2).question.includes('7.5 平方厘米'), true)
})

// Read the exact answers without evaluating any code or using the generator's simplifier.
function magnitude(answer) {
  const [expr] = answer.split(/ (?:平方)?[厘分]?米$/)
  const m = /^(?:(\d+) − )?(\d+)?(?:√(\d+))?(?:\/(\d+))?$/.exec(expr)
  assert.ok(m && (m[2] || m[3]), answer)
  const value = (Number(m[2] ?? 1) * Math.sqrt(Number(m[3] ?? 1))) / Number(m[4] ?? 1)
  return m[1] ? Number(m[1]) - value : value
}

test('all 49 triangles and all 15 templates agree with independent calculations', () => {
  for (let a = 2; a <= 8; a++) {
    for (let b = 2; b <= 8; b++) {
      const c = Math.hypot(a, b)
      const expected = [
        [c, c, c * c, 10 * c, 2 * c],
        [b, a + b - c, Math.round(c) ** 2 === a * a + b * b, 4 * c, a],
        [(a * b) / c, a * b, c, 2 * c, Math.hypot(a + b, a)],
      ]
      for (const [i, level] of levels.entries()) {
        const questions = new Set()
        for (const [index, value] of expected[i].entries()) {
          const q = localQuestion(a, b, level, index)
          assert.equal(q.level, level)
          assert.ok(q.title && q.question && q.explanation)
          questions.add(q.question)
          if (typeof value === 'boolean') {
            assert.equal(q.answer, value ? '是直角三角形。' : '不是直角三角形。')
          } else {
            assert.ok(Math.abs(magnitude(q.answer) - value) < 1e-9, JSON.stringify(q))
          }
        }
        assert.equal(questions.size, 5)
      }
    }
  }
})

test('later sets vary the dimensions deterministically and reject invalid inputs', () => {
  const firsts = Array.from({ length: 49 }, (_, i) => localQuestion(8, 8, '基础', i * 5).question)
  assert.equal(new Set(firsts).size, 49)
  assert.deepEqual(draft, localQuestion(3, 4, '基础', 0))
  for (const side of [0, 1, 3.5, 9, NaN, Infinity]) {
    assert.throws(() => localQuestion(side, 4, '基础', 0), RangeError)
  }
  assert.throws(() => localQuestion(3, 4, '未知', 0), RangeError)
  assert.throws(() => localQuestion(3, 4, '变式', -1), RangeError)
})

test('invalid connection settings and non-PNG image sources never reach fetch', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('unexpected request')
  })
  assert.equal(connectionError(connection), '')
  const cases = [
    { base: 'http://class.example.test' },
    { base: 'https://' },
    { base: '/v1' },
    { base: 'https://user:pass@class.example.test' },
    { base: connection.base + 'chat/completions' },
    { base: connection.base + 'models/' },
    { base: connection.base + '#frag' },
    { base: connection.base + '?token=sample-token' },
    { base: 'https:///host' },
    { model: '' },
    { key: '  ' },
    { key: 'a\nb' },
  ]
  for (const invalid of cases) {
    const c = { ...connection, ...invalid }
    assert.ok(connectionError(c))
    await assert.rejects(askAI(c, prompt), safeError)
  }
  for (const image of [connection.base, 'data:image/svg+xml,<svg />', 'data:image/png;base64,abcd']) {
    await assert.rejects(askAI(connection, { ...prompt, image }), /PNG/)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('chat completions use ephemeral bearer auth and return a clean teacher draft', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    completion(JSON.stringify({ ...draft, answer: '  5 厘米  ', unknown: 'ignore me' })),
  )
  assert.deepEqual(await askAI(connection, prompt), draft)
  assert.equal(fetch.mock.callCount(), 1)
  const [endpoint, init] = fetch.mock.calls[0].arguments
  assert.equal(endpoint, 'https://class.example.test/v1/chat/completions')
  assert.equal(init.method, 'POST')
  assert.equal(init.redirect, 'error')
  assert.equal(init.credentials, 'omit')
  assert.equal(init.referrerPolicy, 'no-referrer')
  assert.equal(new Headers(init.headers).get('authorization'), 'Bearer sample-token')
  assert.doesNotMatch(init.body, /sample-token|class\.example\.test|image_url/)
  const body = JSON.parse(init.body)
  assert.deepEqual(body.response_format, { type: 'json_object' })
  assert.equal(body.model, connection.model)
  assert.equal(body.stream, false)
  assert.equal(body.messages[0].role, 'system')
  assert.deepEqual(JSON.parse(body.messages[1].content), prompt)
})

test('a PNG is attached only on request, and a single fenced JSON object is accepted', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    completion('```json\n' + JSON.stringify(draft) + '\n```'),
  )
  assert.deepEqual(await askAI(connection, { ...prompt, image: png }), draft)
  const parts = JSON.parse(fetch.mock.calls[0].arguments[1].body).messages[1].content
  assert.deepEqual(JSON.parse(parts[0].text), prompt)
  assert.deepEqual(parts[1], { type: 'image_url', image_url: { url: png } })
})

function safeError(error) {
  assert.doesNotMatch(String(error), /https?:|example\.test|sample-token|sensitive/)
  assert.equal(error.cause, undefined)
  return true
}

test('upstream errors, transport failures and broken response bodies are redacted', async (t) => {
  const secret = connection.base + '?sensitive=' + connection.key
  let response
  t.mock.method(globalThis, 'fetch', async () => response())
  for (const status of [400, 401, 403, 404, 429, 500, 502]) {
    response = () => new Response(secret, { status, statusText: secret })
    await assert.rejects(askAI(connection, prompt), safeError)
  }
  response = () => {
    throw new TypeError(secret)
  }
  await assert.rejects(askAI(connection, prompt), safeError)
  response = () => new Response(secret)
  await assert.rejects(askAI(connection, prompt), safeError)
})

test('model replies must contain a usable draft, never executable code', async (t) => {
  let response
  t.mock.method(globalThis, 'fetch', async () => response)
  for (response of [
    Response.json({ choices: [] }),
    completion('null'),
    completion('[]'),
    completion({}),
    completion(JSON.stringify(draft), 'length'),
    completion('throw Error("sensitive")'),
    completion('text outside the object ' + JSON.stringify(draft)),
    ...[
      { question: ' ' },
      { title: 'x'.repeat(73) },
      { answer: 5 },
      { level: '挑战' },
      { explanation: '<script>alert(1)</script>' },
    ].map((change) => completion(JSON.stringify({ ...draft, ...change }))),
  ])
    await assert.rejects(askAI(connection, prompt), /完整的题目/)
})

test('early cancellation and in-flight cancellation both hide the reason', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', pendingRequest)
  const abort = new AbortController()
  const pending = askAI(connection, prompt, abort.signal)
  abort.abort(new Error('sensitive'))
  for (const request of [pending, askAI(connection, prompt, abort.signal)]) {
    await assert.rejects(request, (e) => safeError(e) && e.name === 'AbortError')
  }
  assert.equal(fetch.mock.callCount(), 1)
  assert.ok(fetch.mock.calls[0].arguments[1].signal.aborted)
})

function pendingRequest(_, { signal }) {
  return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
}

test('deadline aborts a stalled request without waiting in real time', async (t) => {
  t.mock.method(globalThis, 'fetch', pendingRequest)
  let expire
  t.mock.method(globalThis, 'setTimeout', (fn) => {
    expire = fn
  })
  const pending = askAI(connection, prompt)
  expire()
  await assert.rejects(pending, /超时/)
})

const locales = {
  'zh-CN': {
    labels: ['基础', '变式', '挑战'],
    language: '简体中文',
    units: ['厘米', '分米', '平方厘米', '米'],
    right: ['不是直角三角形。', '是直角三角形。'],
    title: '求斜边的长',
    text: /[\u4e00-\u9fff]/,
  },
  'zh-Hant': {
    labels: ['基礎', '變式', '挑戰'],
    language: '繁體中文',
    units: ['公分', '分米', '平方公分', '公尺'],
    right: ['不是直角三角形。', '是直角三角形。'],
    title: '求斜邊長',
    text: /[\u4e00-\u9fff]/,
  },
  en: {
    labels: ['Basic', 'Variation', 'Challenge'],
    language: 'English',
    units: ['cm', 'dm', 'cm²', 'm'],
    right: ['No, it is not a right triangle.', 'Yes, it is a right triangle.'],
    title: 'Find the hypotenuse',
    text: /[a-z]{2,}/i,
  },
  ja: {
    labels: ['基礎', '応用', '発展'],
    language: '日本語',
    units: ['cm', 'dm', 'cm²', 'm'],
    right: ['直角三角形ではありません。', '直角三角形です。'],
    title: '斜辺の長さ',
    text: /[ぁ-んァ-ン]/,
  },
}

test('all four languages preserve the exact answer and internal level across the 735 problems', () => {
  assert.deepEqual(localQuestion(3, 4, '基础', 0, 'zh-CN'), draft)
  for (const [locale, copy] of Object.entries(locales)) {
    assert.equal(localQuestion(3, 4, '基础', 0, locale).title, copy.title)
    for (const level of levels) {
      for (let index = 0; index < 245; index++) {
        const reference = localQuestion(3, 4, level, index)
        const result = localQuestion(3, 4, level, index, locale)
        assert.equal(result.level, level)
        if (level === '变式' && index % 5 === 2) {
          assert.equal(result.answer, copy.right[Number(reference.answer === '是直角三角形。')])
        } else {
          const i = locales['zh-CN'].units.findIndex((unit) => reference.answer.endsWith(' ' + unit))
          assert.notEqual(i, -1)
          const number = reference.answer.slice(0, reference.answer.lastIndexOf(' '))
          assert.equal(result.answer, number + ' ' + copy.units[i])
        }
        for (const field of ['title', 'question', 'explanation']) {
          assert.match(result[field], copy.text)
          assert.doesNotMatch(result[field], /undefined|NaN|\$\{/)
          if (locale === 'en') assert.doesNotMatch(result[field], /[\u3040-\u9fff]/)
          if (locale === 'zh-Hant') assert.doesNotMatch(result[field], /边|长|积|图|为|线|题|过|请|则|复|斜边/)
        }
      }
    }
  }
})

test('chat and image prompts localize the output language and level, then restore the lesson level', async (t) => {
  let reply
  const fetch = t.mock.method(globalThis, 'fetch', async () => completion(JSON.stringify(reply)))
  for (const [locale, copy] of Object.entries(locales)) {
    for (const [i, level] of levels.entries()) {
      const local = localQuestion(3, 4, level, 1, locale)
      reply = { ...local, level: copy.labels[i] }
      const input = { level, context: local.title, instruction: local.question }
      for (const image of [undefined, png]) {
        const result = await askAI(connection, { ...input, image }, undefined, locale)
        assert.deepEqual(result, local)
        const { messages } = JSON.parse(fetch.mock.calls.at(-1).arguments[1].body)
        assert.ok(messages[0].content.includes(copy.language))
        assert.ok(messages[0].content.includes(copy.labels[i]))
        assert.match(messages[0].content, /JSON/)
        const user = messages[1].content
        assert.deepEqual(JSON.parse(image ? user[0].text : user), { ...input, level: copy.labels[i] })
        if (image) assert.equal(user[1].image_url.url, png)
      }
      reply.level = copy.labels[(i + 1) % 3]
      await assert.rejects(askAI(connection, input, undefined, locale), /JSON/)
    }
  }
})

test('localized validation, cancellation and API failures retain redaction and distinguish causes', async (t) => {
  let status
  t.mock.method(globalThis, 'fetch', async () => {
    if (!status) throw Error('sensitive')
    return new Response('sensitive', { status })
  })
  const variants = []
  for (const locale of Object.keys(locales)) {
    const errors = []
    function capture(error) {
      safeError(error)
      errors.push(error.message)
      return true
    }
    for (const changes of [
      { base: 'http://example.test' }, { base: 'https://bad:port' },
      { base: connection.base + 'models' }, { key: '' }, { model: '' },
    ]) {
      errors.push(connectionError({ ...connection, ...changes }, locale))
    }
    assert.throws(() => localQuestion(1, 3, '基础', 0, locale), capture)
    assert.throws(() => localQuestion(2, 3, '基础', -1, locale), capture)
    for (const extra of [{ image: 'bad' }, { level: 'wrong' }, { context: '', instruction: '' }]) {
      await assert.rejects(askAI(connection, { ...prompt, ...extra }, undefined, locale), capture)
    }
    await assert.rejects(askAI(connection, prompt, AbortSignal.abort('sensitive'), locale), capture)
    for (status of [400, 401, 404, 429, 503, 200, 0]) {
      await assert.rejects(askAI(connection, prompt, undefined, locale), capture)
    }
    status = 400
    await assert.rejects(askAI(connection, { ...prompt, image: png }, undefined, locale), capture)
    assert.equal(new Set(errors).size, errors.length)
    for (const error of errors) assert.match(error, locales[locale].text)
    variants.push(errors)
  }
  for (let i = 0; i < variants[0].length; i++) {
    assert.equal(new Set(variants.map((messages) => messages[i])).size, 4)
  }
})

test('timeouts are distinct from user cancellation in every language', async (t) => {
  let expire
  t.mock.method(globalThis, 'setTimeout', (fn) => {
    expire = fn
  })
  t.mock.method(globalThis, 'fetch', pendingRequest)
  const timeouts = { 'zh-CN': /超时/, 'zh-Hant': /逾時/, en: /timed out/, ja: /タイムアウト/ }
  for (const [locale, expected] of Object.entries(timeouts)) {
    const request = askAI(connection, prompt, undefined, locale)
    expire()
    await assert.rejects(request, (error) =>
      safeError(error) && error.name !== 'AbortError' && expected.test(error.message),
    )
  }
})
