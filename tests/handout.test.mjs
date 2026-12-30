import assert from 'node:assert/strict'
import test from 'node:test'
import { handoutHtml, printHandout } from '../src/handout.ts'

function exercise(title, question) {
  return {
    kind: 'exercise',
    title,
    body: '未采用的旧题干',
    strokes: ['教师笔迹'],
    exercise: { title, question, level: '变式', answer: '参考值甲', explanation: '推导乙' },
  }
}

const lesson = {
  title: '八年级数学 · 勾股定理',
  pages: [
    { kind: 'proof', title: '概念探究' },
    exercise('梯子', '梯脚距离墙面 3 米。\n梯子长 5 米，顶端离地多高？'),
    { ...exercise('教师笔记', '课堂提示'), kind: 'note' },
    exercise('草坪', '求对角线长度。'),
  ],
}

test('both editions print only exercise cards, in lesson order, in an A4 document', () => {
  const original = structuredClone(lesson)
  for (const teacher of [false, true]) {
    const html = handoutHtml(lesson, teacher)
    assert.match(html, /size:\s*A4 portrait/)
    assert.match(html, /Lino Class/)
    assert.ok(html.includes(lesson.title))
    assert.match(html, /共 2 题/)
    assert.equal(html.match(/<article>/g).length, 2)
    assert.match(html, /01.*梯子.*变式[\s\S]*02.*草坪.*变式/)
    assert.ok(html.includes(lesson.pages[1].exercise.question))
    assert.doesNotMatch(html, /教师笔迹|教师笔记|课堂提示|概念探究|旧题干/)
  }
  assert.deepEqual(lesson, original)
})

test('student HTML excludes solution text entirely and leaves writing space', () => {
  const html = handoutHtml(lesson, false)
  assert.match(html, /学生版/)
  assert.match(html, /班级.*姓名.*日期/)
  assert.equal(html.match(/class="work"/g).length, 2)
  assert.doesNotMatch(html, /教师版|答案|解析|参考值甲|推导乙|<aside>/)
  const page = exercise('课堂练习', '问题')
  for (const field of ['answer', 'explanation']) {
    Object.defineProperty(page.exercise, field, {
      get() {
        assert.fail('Student copy read a solution')
      },
    })
  }
  handoutHtml({ title: '课堂', pages: [page] }, false)
})

test('teacher HTML pairs each solution with its question', () => {
  const html = handoutHtml(lesson, true)
  assert.match(html, /教师版/)
  assert.doesNotMatch(html, /class="work"|class="fields"/)
  for (const card of html.split('<article>').slice(1)) {
    assert.match(card, /参考答案.*参考值甲.*解析.*推导乙/)
  }
})

test('all dynamic text is inert even when it contains closing tags or entities', () => {
  const value = `</title><script>alert(1)</script><img src=x onerror="a">'&lt;`
  const page = exercise(value, value)
  Object.assign(page.exercise, { level: value, answer: value, explanation: value })
  for (const teacher of [false, true]) {
    const html = handoutHtml({ title: value, pages: [page] }, teacher)
    assert.doesNotMatch(html, /<script|<img|<iframe/i)
    assert.match(html, /&lt;\/title&gt;.*&quot;a&quot;&gt;&#39;&amp;lt;/)
    assert.equal(html.match(/&lt;script&gt;/g).length, teacher ? 7 : 5)
  }
})

test('empty lessons fail before creating a print frame', () => {
  for (const pages of [[], [{ kind: 'note' }, { kind: 'proof' }, { kind: 'exercise' }]]) {
    for (const teacher of [false, true]) {
      const empty = { title: '课堂', pages }
      assert.throws(() => handoutHtml(empty, teacher), /添加.*练习题/)
      assert.throws(() => printHandout(empty, teacher), /添加.*练习题/)
    }
  }
})
