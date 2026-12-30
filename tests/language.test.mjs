import assert from 'node:assert/strict'
import test from 'node:test'
import { languages, parseLocale } from '../src/i18n.ts'
import { messages } from '../src/messages.ts'
import { demo, deserialize, exerciseSheet, localizeLesson, newSheet, serialize } from '../src/lesson.ts'
import { handoutHtml } from '../src/handout.ts'
import { localQuestion } from '../src/questions.ts'

test('language links use the same Chinese aliases as Lino CAD', () => {
  for (const tag of ['zh', 'zh-CN', 'zh-Hans', 'zh-Hans-CN']) assert.equal(parseLocale(tag), 'zh-CN')
  for (const tag of ['zh-TW', 'zh_HK', 'zh-Hant', 'zh-Hant-TW', 'zh-mo']) {
    assert.equal(parseLocale(tag), 'zh-Hant')
  }
  assert.equal(parseLocale('EN-us'), 'en')
  assert.equal(parseLocale('ja-JP'), 'ja')
  for (const tag of [null, '', 'fr', 'english', '__proto__']) assert.equal(parseLocale(tag), undefined)
})

test('every translation supplies the same placeholders as the original interface', () => {
  const markers = (s) => (s.match(/\{\w+\}/g) || []).sort()
  for (const [locale, labels] of Object.entries(messages)) {
    for (const [name, original] of Object.entries(messages['zh-CN'])) {
      assert.ok(labels[name].trim(), locale + ' ' + name)
      assert.deepEqual(markers(labels[name]), markers(original), locale + ' ' + name)
      if (locale === 'en') assert.doesNotMatch(labels[name], /\p{Script=Han}/u)
    }
  }
})

test('all demo translations survive file round-trips and preserve annotations, lengths and page IDs', () => {
  for (const from of Object.keys(languages)) {
    const lesson = deserialize(serialize(demo(from)))
    const proof = lesson.pages[0]
    proof.a = 6
    proof.b = 8
    proof.strokes.push({ id: 'ink', width: 5, points: [[100, 100]], color: '#225599' })
    const before = serialize(lesson)
    for (const to of Object.keys(languages)) {
      const translated = localizeLesson(lesson, to)
      const expected = demo(to)
      assert.equal(translated.title, expected.title)
      for (const [i, page] of translated.pages.entries()) {
        assert.equal(page.id, lesson.pages[i].id)
        assert.equal(page.title, expected.pages[i].title)
        assert.equal(page.body, expected.pages[i].body)
        assert.deepEqual(page.exercise, expected.pages[i].exercise)
      }
      assert.deepEqual(translated.pages[0].strokes, proof.strokes)
      assert.equal(translated.pages[0].a, 6)
      assert.equal(translated.pages[0].b, 8)
      assert.deepEqual(localizeLesson(translated, from), lesson)
      assert.equal(serialize(lesson), before)
      for (const teacher of [false, true]) {
        const output = handoutHtml(translated, teacher, to)
        assert.ok(output.includes(expected.pages[1].body))
        assert.equal(output.includes(expected.pages[1].exercise.explanation), teacher)
      }
    }
  }
})

test('switching languages preserves user content and confirmed questions, including edited demo cards', () => {
  const lesson = demo()
  lesson.title = 'Class 8 · 双语'
  lesson.pages[0].body = 'Compare the squares.'
  lesson.pages[1].exercise.answer = 'Four metres'
  lesson.pages[2].title = lesson.pages[2].exercise.title = '近道'
  lesson.pages.push(newSheet('三平方の定理', '手写笔记'))
  lesson.pages.push(exerciseSheet(localQuestion(6, 8, '挑战', 0, 'en')))
  lesson.pages.push(exerciseSheet(demo('ja').pages[1].exercise))
  const imported = deserialize(serialize(lesson))
  for (const locale of Object.keys(languages))
    assert.deepEqual(localizeLesson(imported, locale), imported)
})
