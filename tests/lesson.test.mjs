import assert from 'node:assert/strict'
import test from 'node:test'
import {
  demo,
  deserialize,
  exerciseSheet,
  newSheet,
  pictureFrom,
  readBook,
  saveBook,
  serialize,
} from '../src/lesson.ts'

const png =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const jpeg =
  'data:image/jpeg;base64,/9j/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAALCAABAAEBAREA/8QAJgABAAAAAAAAAAAAAAAAAAAAABABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAAPwA//9k='
const picture = { src: png, x: 80.5, y: 151, w: 510, h: 510 }
const stroke = {
  id: 'old',
  color: '#Dea32180',
  width: 6.5,
  points: [
    [0, 0],
    [10.5, 8],
    [1080, 720],
  ],
}

function book() {
  const lesson = demo()
  Object.assign(lesson.pages[0], { a: 2, b: 8, strokes: [stroke] })
  lesson.pages.push({ ...newSheet('图上标注', '先观察\n再测量'), picture, strokes: [stroke] })
  lesson.pages.push(
    exerciseSheet({
      title: '计算',
      question: '两直角边分别为 5、12，求斜边。',
      level: '基础',
      answer: '13',
      explanation: '√(5² + 12²) = 13。',
    }),
  )
  return lesson
}

// Imported pages and strokes receive fresh IDs, even when they were copied in the editor.
function contents(data) {
  return JSON.parse(JSON.stringify(data, (key, value) => (key === 'id' ? undefined : value)))
}

test('source files preserve note images, ink, interactive lengths, demo sketches and teacher answers', () => {
  const original = book()
  const input = serialize(original)
  assert.equal(JSON.parse(input).format, 'lino-class/1')
  const restored = deserialize(input)
  assert.deepEqual(contents(restored), contents(original))
  assert.deepEqual(contents(deserialize(serialize(restored))), contents(original))
  const ids = restored.pages.flatMap((p) => [p.id, ...p.strokes.map((s) => s.id)])
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(ids.every((id) => id && !input.includes(id)))
})

test('untrusted import fields cannot override the displayed question or enter the next export', () => {
  const lesson = structuredClone(book())
  const card = lesson.pages[1]
  const untrusted = JSON.parse(
    '{"__proto__":{"polluted":true},"apiKey":"discard-me","onclick":"discard-me"}',
  )
  for (const obj of [lesson, card, card.exercise, lesson.pages[3].picture, lesson.pages[3].strokes[0]]) {
    Object.defineProperties(obj, Object.getOwnPropertyDescriptors(untrusted))
  }
  card.exercise.question = 'discard-me'
  card.exercise.title = 'discard-me'
  card.sketch = 'discard-me'
  const restored = deserialize(serialize(lesson))
  assert.equal(restored.pages[1].exercise.question, card.body)
  assert.equal(restored.pages[1].exercise.title, card.title)
  assert.doesNotMatch(serialize(restored), /__proto__|polluted|discard-me|apiKey|onclick/)
  assert.equal({}.polluted, undefined)
})

test('import rejects broken JSON, unsupported versions, invalid pages and missing solutions', () => {
  for (const text of ['{', 'null', '{}', JSON.stringify({ format: 'lino-class/2', lesson: demo() })]) {
    assert.throws(() => deserialize(text))
  }
  const pages = Array.from({ length: 150 }, () => newSheet())
  assert.equal(deserialize(serialize({ title: '边界', pages })).pages.length, 150)
  for (const invalid of [[], [...pages, newSheet()], null]) {
    assert.throws(() => deserialize(serialize({ title: '边界', pages: invalid })))
  }
  const exercise = demo().pages[1].exercise
  for (const change of [
    { title: '  ' },
    { title: 'x'.repeat(81) },
    { body: 'x'.repeat(2401) },
    { kind: 'unknown' },
    { a: 1 },
    { b: 9 },
    { a: 3.2 },
    { b: '4' },
    { body: '' },
    { exercise: null },
    { exercise: { ...exercise, answer: ' ' } },
    { exercise: { ...exercise, level: '错误' } },
    { exercise: { ...exercise, explanation: [] } },
  ]) {
    const lesson = demo()
    Object.assign(lesson.pages[1], change)
    assert.throws(() => deserialize(serialize(lesson)), /课件格式/)
  }
})

function importNote(fields) {
  return deserialize(serialize({ title: '测试', pages: [{ ...newSheet(), ...fields }] })).pages[0]
}

test('stroke colors must be literal hex strings, with finite coordinates and bounded widths', () => {
  assert.equal(importNote({ strokes: [{ ...stroke, color: '#00ff00' }] }).strokes[0].color, '#00ff00')
  for (const change of [
    { color: 'url(https://example.test)' },
    { color: '#gggggg' },
    { color: ['#123456'] },
    { width: 0 },
    { width: 61 },
    { width: '12' },
    { points: [] },
    { points: [[10]] },
    { points: [[0, 0, 0]] },
    { points: [[-5000, 3]] },
    { points: [[null, 1]] },
  ]) {
    assert.throws(
      () => importNote({ strokes: [{ ...stroke, ...change }] }),
      /课件格式/,
      JSON.stringify(change),
    )
  }
})

test('note images require in-bounds geometry and an embedded PNG or JPEG with matching header', () => {
  assert.deepEqual(importNote({ picture }).picture, picture)
  assert.equal(importNote({ picture: { ...picture, src: jpeg } }).picture.src, jpeg)
  for (const change of [{ x: -1 }, { y: 600 }, { w: 0 }, { h: 800 }, { x: '2' }]) {
    assert.throws(() => importNote({ picture: { ...picture, ...change } }), /课件格式/)
  }
  for (const src of [
    'https://example.test/a.png',
    'javascript:alert(1)',
    'data:image/svg+xml;base64,PHN2Zy8+',
    'data:image/png;base64,AAAA',
    'data:image/jpeg;base64,====',
    png.replace('png', 'jpeg'),
    jpeg.replace('jpeg', 'png'),
    png + '=',
    png.slice(0, -4) + 'a==a',
  ]) {
    assert.throws(() => importNote({ picture: { ...picture, src } }), /课件格式/, src)
  }
})

test('picture picker rejects unsupported MIME types and oversized files before browser decoding', async () => {
  for (const type of ['image/svg+xml', 'application/pdf', 'text/plain']) {
    await assert.rejects(pictureFrom(new File(['test'], 'a.png', { type })), /PNG、JPEG 或 WebP/)
  }
  await assert.rejects(pictureFrom({ type: 'image/jpeg', size: 12 * 1024 * 1024 + 1 }), /12 MB/)
})

test('browser persistence round-trips the current serialized book and reports aborted writes', async (t) => {
  // Node has no IndexedDB. Model the asynchronous open, get and commit events used by lesson.ts.
  const old = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'indexedDB', old)
    else delete globalThis.indexedDB
  })
  const records = new Map()
  let failWrite = false
  const db = {
    createObjectStore(name) {
      assert.equal(name, 'books')
    },
    transaction(name, mode) {
      assert.equal(name, 'books')
      const tx = {
        objectStore() {
          return {
            get(key) {
              const read = { result: records.get(key) }
              queueMicrotask(() => read.onsuccess())
              return read
            },
            put(data, key) {
              assert.equal(mode, 'readwrite')
              queueMicrotask(() => {
                if (failWrite) {
                  tx.error = new Error('storage full')
                  tx.onabort()
                } else {
                  records.set(key, data)
                  tx.oncomplete()
                }
              })
            },
          }
        },
      }
      return tx
    },
  }
  const indexedDB = {
    open() {
      const request = { result: db }
      queueMicrotask(() => {
        request.onupgradeneeded()
        request.onsuccess()
      })
      return request
    },
  }
  Object.defineProperty(globalThis, 'indexedDB', { value: indexedDB, configurable: true })
  assert.equal(await readBook(), undefined)
  const lesson = book()
  await saveBook(lesson)
  assert.equal(records.get('current'), serialize(lesson))
  assert.deepEqual(contents(await readBook()), contents(lesson))
  failWrite = true
  await assert.rejects(saveBook(demo()), /storage full/)
  assert.deepEqual(contents(await readBook()), contents(lesson))
})
