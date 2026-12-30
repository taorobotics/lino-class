import { useId, useLayoutEffect, useReducer, useRef, type PointerEvent, type Ref } from 'react'
import { fontStack } from './fonts.ts'
import Proof from './Proof'
import Ink, { Strokes, type Tool, type Box } from './Ink'
import type { Sheet } from './lesson'
import { levelLabel, tr, type Locale } from './i18n.ts'

const context = document.createElement('canvas').getContext('2d')!
function Text({
  font,
  text,
  y,
  width = 958,
  height,
  size = 30,
  color = '#203449',
  x = 60,
  weight = 500,
}: {
  font: string
  text: string
  y: number
  width?: number
  height: number
  size?: number
  color?: string
  x?: number
  weight?: number
}) {
  // Keep Latin words (including contractions), digits and punctuation together.
  // CJK text can still wrap between characters, even in a mixed-language lesson.
  const tokens =
    text
      .replace(/\r\n?/g, '\n')
      .match(
        /\n|[^\S\n]+|[（【《“「『(]*(?:[\p{Script=Latin}\p{N}\p{M}]+(?:[’'‑.-][\p{Script=Latin}\p{N}\p{M}]+)*|.)[，、。！？；：）】”》」』.,?!;:)]*/gu,
      ) ?? []
  let lines: string[] = []
  while (size >= 10) {
    context.font = weight + ' ' + size + 'px ' + font
    let line = ''
    lines = []
    for (const token of tokens) {
      if (token === '\n') {
        lines.push(line.trimEnd())
        line = ''
        continue
      }
      if (line && token.trim() && context.measureText(line + token).width > width) {
        lines.push(line.trimEnd())
        line = ''
      }
      line += token
    }
    lines.push(line.trimEnd())
    if (
      size === 10 ||
      (lines.length * size * 1.45 <= height &&
        lines.every((value) => context.measureText(value).width <= width))
    )
      break
    size = Math.max(10, size - 2)
  }
  const limit = Math.max(1, Math.floor(height / (size * 1.45)))
  if (lines.length > limit) {
    let last = lines[limit - 1]
    if (context.measureText(last + '…').width > width) {
      last = last.replace(/\s+[\p{Script=Latin}\p{N}'’-]+[.,?!;:)]?$|.$/u, '').trimEnd()
    }
    lines[limit - 1] = last + '…'
  }
  return (
    <text aria-label={text} fill={color} fontSize={size} fontWeight={weight}>
      {lines.slice(0, limit).map((line, i) => (
        <tspan
          key={i}
          x={x}
          y={y + size * (1 + i * 1.45)}
          textLength={context.measureText(line).width > width ? width : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {line}
        </tspan>
      ))}
    </text>
  )
}
function Illustration({ ladder, locale }: { ladder: boolean; locale: Locale }) {
  return ladder ? (
    <g
      role="img"
      aria-label={tr(
        locale,
        '5 米长的梯子，梯脚距墙 3 米',
        '5 公尺長的梯子，梯腳距牆 3 公尺',
        'A 5 m ladder with its base 3 m from the wall',
        '長さ 5 m のはしごの足元は壁から 3 m',
      )}
      transform="translate(125 292)"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M0 0v294h315" fill="none" stroke="#b3c6e0" strokeWidth="12" />
      <path
        d="M8 35V287H197Z"
        fill="#e3efff"
        stroke="#2857dc"
        strokeDasharray="8 6"
        strokeWidth="2"
      />
      <path d="M8 261h26v26" fill="none" stroke="#355480" strokeWidth="3" />
      <g transform="translate(8 35) rotate(-36.87)">
        <path d="M-15 0V315M15 0V315" stroke="#c67a18" strokeWidth="8" />
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d={'M-15 ' + (i * 30 + 20) + 'h30'} stroke="#efaa36" strokeWidth="6" />
        ))}
      </g>
      <g fontSize="27" fontWeight="600">
        <text x="148" y="133" fill="#af6312">
          5 m
        </text>
        <text x="78" y="338" fill="#244fab">
          3 m
        </text>
        <text x="-42" y="174" fill="#244fab">
          ?
        </text>
      </g>
    </g>
  ) : (
    <g
      role="img"
      aria-label={tr(
        locale,
        '长 12 米、宽 5 米的矩形及对角线 AB',
        '長 12 公尺、寬 5 公尺的矩形及對角線 AB',
        'A 12 m by 5 m rectangle with diagonal AB',
        '縦 5 m、横 12 m の長方形と対角線 AB',
      )}
      transform="translate(89 336)"
    >
      <rect width="356" height="148" rx="4" fill="#ddf6ec" stroke="#078b77" strokeWidth="3" />
      <path d="M0 148L356 0" strokeDasharray="12 8" stroke="#0a9585" strokeWidth="5" />
      <path d="M0 148H356V0" fill="none" stroke="#3862dc" strokeWidth="7" />
      <g fill="#254ecf">
        <circle cy="148" r="10" />
        <circle cx="356" r="10" />
      </g>
      <g fill="#214276" fontWeight="600" fontSize="26">
        <text x="149" y="199">
          12 m
        </text>
        <text x="369" y="85">
          5 m
        </text>
        <text y="130" x="-23">
          A
        </text>
        <text y="-16" x="350">
          B
        </text>
      </g>
    </g>
  )
}
type Props = {
  locale?: Locale
  page: Sheet
  revealed: boolean
  svgRef?: Ref<SVGSVGElement>
  patch?: (data: Partial<Sheet>, live?: boolean) => void
  tool?: Tool
  color?: string
  box?: Box
  onCrop?: (box: Box) => void
  grid?: boolean
}
export default function Board({
  locale = 'zh-CN',
  page: p,
  revealed,
  svgRef,
  patch,
  tool = 'select',
  color = '#285bd8',
  onCrop,
  box,
  grid = true,
}: Props) {
  const pattern = useId()
  const drag = useRef<{ x: number; y: number; id: number } | null>(null)
  const movable = !!patch && tool === 'select'
  const q = p.exercise
  const font = fontStack(locale)
  // Recalculate the canvas line breaks and SVG badge width after a font swap.
  const [, remeasure] = useReducer((n: number) => n + 1, 0)
  useLayoutEffect(() => {
    document.fonts.addEventListener('loadingdone', remeasure)
    return () => document.fonts.removeEventListener('loadingdone', remeasure)
  }, [])
  const badge = q
    ? levelLabel(q.level, locale) + tr(locale, '练习', '練習', '', '問題')
    : tr(locale, '互动探究', '互動探究', 'Explore', '探究活動')
  context.font = '600 19px ' + font
  const badgeWidth = Math.max(126, Math.ceil(context.measureText(badge).width) + 30)
  function position(e: PointerEvent<SVGImageElement>) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.ownerSVGElement!.getScreenCTM()!.inverse(),
    )
  }
  function moveImage(e: PointerEvent<SVGImageElement>, end = false) {
    const d = drag.current,
      img = p.picture
    if (!img || !d || d.id !== e.pointerId) return
    const point = position(e)
    patch?.(
      {
        picture: {
          ...img,
          x: Math.min(1080 - img.w, Math.max(0, point.x - d.x)),
          y: Math.min(720 - img.h, Math.max(0, point.y - d.y)),
        },
      },
      !end,
    )
    if (end) drag.current = null
  }
  const start = p.sketch ? 546 : 60,
    width = p.sketch ? 470 : 957
  return (
    <svg
      ref={svgRef}
      lang={locale}
      viewBox="0 0 1080 720"
      aria-label={p.title}
      fontFamily={font}
      fontWeight={500}
      style={{ display: 'block', width: '100%', height: '100%', userSelect: 'none', fontVariantNumeric: 'normal' }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id={pattern} width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="1" fill="#cfdbec" />
        </pattern>
      </defs>
      <rect width="1080" height="720" fill="white" />
      {grid && <rect width="1080" height="720" fill={'url(#' + pattern + ')'} opacity=".62" />}
      <path d="M43 45V79" stroke="#3663ea" strokeWidth="7" strokeLinecap="round" />
      <Text
        font={font}
        text={p.title}
        y={36}
        x={62}
        width={p.kind === 'note' ? 960 : 942 - badgeWidth}
        height={63}
        size={40}
        weight={700}
        color="#122745"
      />
      {p.kind !== 'note' && (
        <g transform={`translate(${1024 - badgeWidth} 39)`}>
          <rect width={badgeWidth} height="42" rx="10" fill={q ? '#e7f7f0' : '#eef3ff'} />
          <text
            x={badgeWidth / 2}
            y="28"
            textAnchor="middle"
            fontSize="19"
            fontWeight="600"
            fill={q ? '#057967' : '#315bca'}
          >
            {badge}
          </text>
        </g>
      )}
      {p.kind === 'proof' && (
        <>
          <Text font={font} y={98} text={p.body} size={23} height={48} color="#536680" />
          <Proof
            locale={locale}
            a={p.a}
            b={p.b}
            interactive={movable}
            revealed={revealed}
            onChange={(a, b, c) => patch?.({ a, b }, !c)}
          />
        </>
      )}
      {q && (
        <>
          <Text font={font} text={q.question} y={111} height={p.sketch ? 139 : 211} size={32} />
          {p.sketch && <Illustration ladder={p.sketch === 'ladder'} locale={locale} />}
          {revealed ? (
            <g>
              <path d={'M' + start + ' 321h' + width} stroke="#9eb8d6" strokeWidth="1.5" />
              <Text
                font={font}
                text={tr(locale, '答案  ', '答案  ', 'Answer  ', '答え  ') + q.answer}
                x={start}
                y={347}
                width={width}
                height={86}
                size={30}
                color="#057765"
                weight={700}
              />
              <Text
                font={font}
                text={q.explanation}
                x={start}
                y={449}
                width={width}
                height={234}
                size={25}
                color="#304563"
              />
            </g>
          ) : (
            <g>
              <text x={start} y="353" fontSize="21" fontWeight="600" fill="#8190a6">
                {tr(locale, '解题过程', '解題過程', 'Show your work', '考え方と計算')}
              </text>
              {[419, 499, 579, 659].map((y) => (
                <path
                  key={y}
                  d={'M' + start + ' ' + y + 'h' + width}
                  stroke="#bccce1"
                  strokeDasharray="7 7"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          )}
        </>
      )}
      {p.kind === 'note' && (
        <Text font={font} text={p.body} y={108} size={31} height={p.picture ? 80 : 545} />
      )}
      {p.picture && (
        <image
          aria-label={tr(locale, '插入的图片', '插入的圖片', 'Inserted image', '挿入した画像')}
          href={p.picture.src}
          x={p.picture.x}
          y={p.picture.y}
          width={p.picture.w}
          height={p.picture.h}
          style={{ cursor: movable ? 'move' : 'default', touchAction: 'none' }}
          pointerEvents={movable ? 'auto' : 'none'}
          onPointerDown={(e) => {
            if (!movable || !p.picture || !e.isPrimary || e.button !== 0) return
            e.preventDefault()
            const at = position(e)
            drag.current = { x: at.x - p.picture.x, y: at.y - p.picture.y, id: e.pointerId }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => moveImage(e)}
          onPointerUp={(e) => moveImage(e, true)}
          onPointerCancel={(e) => moveImage(e, true)}
        />
      )}
      {patch && onCrop ? (
        <Ink
          strokes={p.strokes}
          tool={tool}
          box={box}
          onChange={(strokes) => patch({ strokes })}
          onCrop={onCrop}
          color={color}
        />
      ) : (
        <Strokes strokes={p.strokes} />
      )}
    </svg>
  )
}
