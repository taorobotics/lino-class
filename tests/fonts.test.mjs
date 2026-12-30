import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fontStack } from '../src/fonts.ts'
import { handoutHtml } from '../src/handout.ts'
import { demo } from '../src/lesson.ts'

const read = (file) => readFileSync(new URL('../' + file, import.meta.url))

test('all four locales use the same bundled faces for interface, whiteboard and print', () => {
  const css = read('src/fonts.css').toString()
  for (const [locale, region] of Object.entries({ 'zh-CN': 'sc', 'zh-Hant': 'tc', ja: 'jp', en: 'sc' })) {
    const stack = fontStack(locale)
    assert.ok(css.replaceAll("'", '"').includes(stack))
    for (const teacher of [false, true]) {
      const html = handoutHtml(demo(locale), teacher, locale)
      assert.ok(html.includes(stack))
      assert.ok(html.includes("font-src 'self'"))
      const files = [...html.matchAll(/url\("\.\/fonts\/([^"]+)"\)/g)].map((match) => match[1])
      assert.deepEqual(files, ['manrope.woff2', 'noto-' + region + '.woff2'])
      for (const file of files) {
        assert.ok(css.includes('/fonts/' + file))
        const bytes = read('public/fonts/' + file)
        assert.equal(bytes.toString('ascii', 0, 4), 'wOF2')
        assert.equal(bytes.readUInt32BE(8), bytes.length)
      }
    }
  }
})
