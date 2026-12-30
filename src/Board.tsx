import { useId, useRef, type PointerEvent, type Ref } from 'react'
import Proof from './Proof'
import Ink, { Strokes, type Tool, type Box } from './Ink'
import type { Sheet } from './lesson'
const font = '"Segoe UI","PingFang SC","Microsoft Yahei",sans-serif'
const context = document.createElement('canvas').getContext('2d')!
function Text({
  text,
  y,
  width = 958,
  height,
  size = 30,
  color = '#203449',
  x = 60,
  weight = 500,
}: {
  text: string
  y: number
  width?: number
  height: number
  size?: number
  color?: string
  x?: number
  weight?: number
}) {
  let lines: string[] = []
  while (size >= 10) {
    context.font = weight + ' ' + size + 'px ' + font
    let line = ''
    lines = []
    for (const c of text) {
      if (c === '\n') {
        lines.push(line)
        line = ''
        continue
      }
      if (context.measureText(line + c).width > width) {
        // Prefer a recent sentence boundary and keep closing punctuation off the next line.
        const boundary =
          Math.max(line.lastIndexOf('。'), line.lastIndexOf('？'), line.lastIndexOf('！')) + 1
        let split = boundary && line.length - boundary <= 6 ? boundary : line.length
        if (split === line.length && /[，、。！？；：）】”》]/.test(c)) {
          split = Array.from(line).slice(0, -1).join('').length
        }
        lines.push(line.slice(0, split))
        line = line.slice(split).trimStart()
      }
      line += c
    }
    lines.push(line)
    if (lines.length * size * 1.45 <= height || size === 10) break
    size = Math.max(10, size - 2)
  }
  const limit = Math.max(1, Math.floor(height / (size * 1.45)))
  if (lines.length > limit) lines[limit - 1] = lines[limit - 1].slice(0, -2) + '…'
  return (
    <text fill={color} fontSize={size} fontWeight={weight}>
      {lines.slice(0, limit).map((line, i) => (
        <tspan key={i} x={x} y={y + size * (1 + i * 1.45)}>
          {line}
        </tspan>
      ))}
    </text>
  )
}
function Illustration({ ladder }: { ladder: boolean }) {
  return ladder ? (
    <g transform="translate(125 292)" strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 0v294h315" fill="none" stroke="#b3c6e0" strokeWidth="12" />
      <path d="M8 35V287H197Z" fill="#e3efff" stroke="#2857dc" strokeDasharray="8 6" strokeWidth="2" />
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
    <g transform="translate(89 336)">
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
      viewBox="0 0 1080 720"
      aria-label={p.title}
      fontFamily={font}
      style={{ display: 'block', width: '100%', height: '100%', userSelect: 'none' }}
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
        text={p.title}
        y={36}
        x={62}
        width={842}
        height={63}
        size={40}
        weight={700}
        color="#122745"
      />
      {p.kind !== 'note' && (
        <g transform="translate(898 39)">
          <rect width="126" height="42" rx="10" fill={q ? '#e7f7f0' : '#eef3ff'} />
          <text
            x="63"
            y="28"
            textAnchor="middle"
            fontSize="19"
            fontWeight="600"
            fill={q ? '#057967' : '#315bca'}
          >
            {q ? q.level + '练习' : '互动探究'}
          </text>
        </g>
      )}
      {p.kind === 'proof' && (
        <>
          <Text y={98} text={p.body} size={23} height={48} color="#536680" />
          <Proof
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
          <Text text={q.question} y={111} height={p.sketch ? 139 : 211} size={32} />
          {p.sketch && <Illustration ladder={p.sketch === 'ladder'} />}
          {revealed ? (
            <g>
              <path d={'M' + start + ' 321h' + width} stroke="#9eb8d6" strokeWidth="1.5" />
              <Text
                text={'答案  ' + q.answer}
                x={start}
                y={347}
                width={width}
                height={86}
                size={30}
                color="#057765"
                weight={700}
              />
              <Text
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
                解题过程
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
      {p.kind === 'note' && <Text text={p.body} y={108} size={31} height={p.picture ? 80 : 545} />}
      {p.picture && (
        <image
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
