import type { Lesson } from './lesson.ts'

function text(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const styles = `
  @page {
    size: A4 portrait;
    margin: 16mm 17mm 17mm;
    @bottom-left {
      content: "Lino Class";
      font: bold 9pt Arial, sans-serif;
      color: #77869e;
    }
    @bottom-right {
      content: counter(page) "  /  " counter(pages);
      font: 9pt Arial, sans-serif;
      color: #586781;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #162742;
    font: 11.5pt/1.8 "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
    overflow-wrap: anywhere;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  @media screen { body { max-width: 176mm; margin: 16mm auto; } }
  h1, h2, p { margin: 0; }
  header, h2 { break-after: avoid; }
  header { border-bottom: .45mm solid #315be7; padding-bottom: 5mm; }
  .mast, .fields, h2 { display: flex; align-items: baseline; justify-content: space-between; }
  .mast { font-size: 10pt; color: #50617a; }
  .brand { color: #315be7; font: bold 14pt Arial, sans-serif; letter-spacing: -.4pt; }
  .brand::before {
    content: ""; display: inline-block; width: 2.6mm; height: 2.8mm;
    border: solid #315be7; border-width: 0 0 1.2mm 1.2mm; margin-right: 1.5mm;
  }
  h1 { margin-top: 5mm; font-size: 21pt; line-height: 1.42; }
  .fields { margin-top: 5mm; color: #495d78; font-size: 10.5pt; }
  .fields span::after {
    content: ""; display: inline-block; width: 41mm; margin-left: 2mm;
    border-bottom: .25mm solid #95a3b7;
  }
  article { padding: 8mm 0 1mm 13mm; break-inside: avoid; }
  /* A long first question can flow onto page two without orphaning the header. */
  article:first-child { break-inside: auto; }
  h2 { position: relative; gap: 4mm; font-size: 13pt; line-height: 1.5; margin-bottom: 2mm; }
  h2 b { position: absolute; left: -13mm; color: #315be7; font: bold 15pt/1.3 Arial, sans-serif; }
  h2 small {
    flex-shrink: 0; padding: .15mm 2mm; font-size: 9pt; font-weight: 500;
    border: .2mm solid #cbd5e5; border-radius: 1mm; color: #526687;
  }
  p { white-space: pre-wrap; orphans: 2; widows: 2; }
  article > p { font-size: 12.5pt; line-height: 1.7; }
  .work { break-inside: avoid; break-before: avoid; margin-top: 1mm; }
  .work div { height: 9mm; border-bottom: .2mm solid #c5cfdc; }
  aside { border-left: .65mm solid #315be7; margin-top: 3mm; padding-left: 4mm; }
  aside p + p { margin-top: 1.5mm; }
  aside strong { color: #254abd; margin-right: 3mm; }
`

export function handoutHtml(lesson: Lesson, teacher: boolean): string {
  const questions = lesson.pages.flatMap((page) =>
    page.kind === 'exercise' && page.exercise ? [{ title: page.title, q: page.exercise }] : [],
  )
  if (!questions.length) throw new Error('请先添加一道练习题，再打印随堂练习。')

  const edition = teacher ? '教师版' : '学生版'
  const lines = questions.length === 1 ? 12 : questions.length === 2 ? 7 : 4
  const cards = questions
    .map(({ title, q }, index) => {
      // Never read or embed the solution fields in a student document.
      const extra = teacher
        ? `<aside><p><strong>参考答案</strong>${text(q.answer)}</p><p><strong>解析</strong>${text(q.explanation)}</p></aside>`
        : `<div class="work" aria-hidden="true">${'<div></div>'.repeat(lines)}</div>`
      return `<article>
      <h2><b>${String(index + 1).padStart(2, '0')}</b><span>${text(title)}</span><small>${text(q.level)}</small></h2>
      <p>${text(q.question)}</p>${extra}
    </article>`
    })
    .join('\n')

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>${text(lesson.title)} · 随堂练习 · ${edition}</title>
  <style>${styles}</style>
</head>
<body>
  <header>
    <div class="mast"><span class="brand">Lino Class</span><span>随堂练习　·　${edition}　·　共 ${questions.length} 题</span></div>
    <h1>${text(lesson.title)}</h1>
    ${teacher ? '' : '<div class="fields"><span>班级</span><span>姓名</span><span>日期</span></div>'}
  </header>
  <main>${cards}</main>
</body>
</html>`
}

export function printHandout(lesson: Lesson, teacher: boolean): void {
  const html = handoutHtml(lesson, teacher)
  const frame = document.createElement('iframe')
  frame.title = 'Lino Class 随堂练习'
  frame.tabIndex = -1
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals')
  // Chromium needs a laid-out document. Keep it off screen until afterprint.
  frame.style.cssText =
    'position:fixed;left:-220mm;top:0;width:210mm;height:297mm;border:0;pointer-events:none'
  frame.addEventListener(
    'load',
    () => {
      const target = frame.contentWindow
      if (!target) return frame.remove()
      // Some browsers suppress afterprint when they block a print dialog.
      const fallback = window.setTimeout(() => frame.remove(), 300_000)
      target.addEventListener(
        'afterprint',
        () => {
          window.clearTimeout(fallback)
          frame.remove()
        },
        { once: true },
      )
      target.print()
    },
    { once: true },
  )
  frame.srcdoc = html
  document.body.append(frame)
}
