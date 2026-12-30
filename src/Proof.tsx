import { useId, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { tr, type Locale } from './i18n.ts'

type Props = {
  locale?: Locale
  a: number
  b: number
  revealed: boolean
  interactive: boolean
  onChange?: (a: number, b: number, commit: boolean) => void
}

type Leg = 'a' | 'b'
type Drag = {
  id: number
  leg: Leg
  start: number
  a: number
  b: number
  unit: number
  value: number
}

const blue = '#3664e8'
const teal = '#079e91'
const gold = '#eb9425'
const ink = '#273650'
const muted = '#64738a'
const rule = '#dce3ee'
const math = 'Cambria, Georgia, "Times New Roman", serif'
const numbers = 'Manrope, "Segoe UI", Arial, sans-serif'
const snap = (value: number) => Math.max(2, Math.min(8, Math.round(value)))

/** Grid lines are one real unit apart, including on non-integral square sides. */
function Square({
  length,
  unit,
  color,
  transform,
}: {
  length: number
  unit: number
  color: string
  transform: string
}) {
  const size = length * unit
  const lines = []
  for (let i = 1; i < length; i++) {
    const t = i * unit
    lines.push(`M${t} 0V${size} M0 ${t}H${size}`)
  }
  return (
    <g transform={transform}>
      <rect width={size} height={size} fill={color} fillOpacity={0.105} />
      <path
        d={lines.join(' ')}
        fill="none"
        stroke={color}
        strokeOpacity={0.43}
        strokeWidth={1.05}
      />
      <rect width={size} height={size} stroke={color} strokeWidth={2.2} fill="none" />
    </g>
  )
}

function Area({
  x,
  y,
  size,
  color,
  halo,
  value,
}: {
  x: number
  y: number
  size: number
  color: string
  halo: string
  value: number | string
}) {
  const fontSize = Math.min(53, Math.max(25, size * 0.316))
  return (
    <text
      x={x}
      y={y + fontSize * 0.35}
      textAnchor="middle"
      fontSize={fontSize}
      fontFamily={numbers}
      fontWeight={700}
      fill={color}
      letterSpacing={-0.8}
      paintOrder="stroke"
      stroke={halo}
      strokeWidth={fontSize * 0.15}
    >
      {value}
    </text>
  )
}

function Calculation({
  a,
  b,
  revealed,
  locale,
}: Required<Pick<Props, 'a' | 'b' | 'revealed' | 'locale'>>) {
  const area = a * a + b * b
  const c = Math.sqrt(area)
  const exact = Number.isInteger(c)
  const result = exact ? String(c) : c.toFixed(2)
  const rootWidth = String(area).length * 22 + 6
  const answerWidth = result.length * 26 - (exact ? 0 : 12)
  const answerX = 160 + rootWidth
  const equationWidth = answerX + answerWidth
  return (
    <g transform="translate(630 216)">
      <g transform="translate(0 2)" fill="none" stroke={muted} strokeWidth={1.35}>
        <rect x={1} y={1} width={16} height={16} rx={2} />
        <path d="M9 1V17 M1 9H17" />
      </g>
      <text x={28} y={17} fill={muted} fontSize={15}>
        {tr(
          locale,
          '每个整格的面积为 1',
          '每個整格的面積為 1',
          'Each full cell has area 1',
          '1 マスの面積は 1',
        )}
      </text>
      <g fontFamily={math} fontSize={21} fontStyle="italic" fontWeight={600}>
        <text x={246} y={18} fill={blue}>
          a<tspan fontStyle="normal"> = {a}</tspan>
        </text>
        <text x={344} y={18} fill={teal}>
          b<tspan fontStyle="normal"> = {b}</tspan>
        </text>
      </g>
      <path d="M0 40H392 M0 196H392" stroke={rule} strokeWidth={1.2} />

      <g textAnchor="middle">
        {[
          { symbol: 'a', x: 46, color: blue, value: a * a },
          { symbol: 'b', x: 196, color: teal, value: b * b },
          { symbol: 'c', x: 346, color: gold, value: revealed ? area : '?' },
        ].map(({ symbol, x, color, value }) => (
          <g key={symbol} fill={color}>
            <text
              x={x - 9}
              y={106}
              fontFamily={math}
              fontWeight={600}
              fontStyle="italic"
              fontSize={54}
            >
              {symbol}
            </text>
            <text x={x + 14} y={85} fontFamily={math} fontWeight={600} fontSize={29}>
              2
            </text>
            <text x={x} y={164} fontFamily={numbers} fontSize={35} fontWeight={600}>
              {value}
            </text>
          </g>
        ))}
        <g fontFamily={math} fontWeight={400} fill={ink}>
          <text x={121} y={106} fontSize={43}>
            +
          </text>
          <text x={121} y={163} fontSize={36}>
            +
          </text>
          {revealed ? (
            <>
              <text x={271} y={106} fontSize={43}>
                =
              </text>
              <text x={271} y={163} fontSize={36}>
                =
              </text>
            </>
          ) : (
            <path d="M271 66V169" stroke="#bac7d9" strokeDasharray="3 6" strokeWidth={1.7} />
          )}
        </g>
      </g>

      {revealed ? (
        <>
          <g transform="translate(0 222)">
            <path d="M1 1V16H20Z" fill="#fff4df" stroke="#acbacf" strokeWidth={1.5} />
            <path d="M1 1L20 16" stroke={gold} strokeWidth={2.6} />
          </g>
          <text x={30} y={237} fontSize={16} fontWeight={600} fill={ink}>
            {tr(locale, '斜边长度', '斜邊長度', 'Hypotenuse length', '斜辺の長さ')}
          </text>
          <g transform={`translate(${(392 - equationWidth) / 2} 308)`} fill={ink} fontFamily={math}>
            <text y={0} fontSize={52} fontStyle="italic" fontWeight={600} fill={gold}>
              c
            </text>
            <text x={38} y={-2} fontSize={40}>
              =
            </text>
            <path
              d={`M76 -14l6 -4 9 21 12 -43h${rootWidth + 3}`}
              stroke={ink}
              strokeWidth={2.5}
              fill="none"
            />
            <text x={105 + rootWidth / 2} y={-2} textAnchor="middle" fontSize={41}>
              {area}
            </text>
            <text x={119 + rootWidth} y={-2} fontSize={40}>
              {exact ? '=' : '≈'}
            </text>
            <text x={answerX} fontWeight={700} fontFamily={numbers} fontSize={45} fill={gold}>
              {result}
            </text>
            <path
              d={`M${answerX - 5} 11q${answerWidth * 0.52} -5 ${answerWidth + 11} -2`}
              fill="none"
              stroke={gold}
              strokeWidth={3.4}
              opacity={0.77}
            />
          </g>
        </>
      ) : (
        <>
          <text y={242} fontSize={18} fill={ink} fontWeight={600}>
            {tr(locale, '先猜一猜', '先猜一猜', 'Make a prediction', '予想してみよう')}
          </text>
          <text y={282} fontSize={20} fill={ink}>
            {tr(
              locale,
              '把蓝色和绿色正方形的面积相加，',
              '把藍色和綠色正方形的面積相加，',
              'Add the blue and green areas.',
              '青と緑の正方形の面積を足すと、',
            )}
          </text>
          <text y={314} fontSize={20} fill={ink}>
            {tr(
              locale,
              '与橙色正方形的面积有什么关系？',
              '和橘色正方形的面積有什麼關係？',
              'How does the orange area compare?',
              'オレンジの正方形の面積と比べると？',
            )}
          </text>
        </>
      )}
      <g transform="translate(0 368)">
        <g stroke={blue} fill="none" strokeWidth={1.6}>
          <circle cx={11} r={5} fill="#eaf0ff" />
          <path d="M2 -6a11 11 0 0 0 0 12M20 -6a11 11 0 0 1 0 12" />
        </g>
        <text x={33} y={5} fill={muted} fontSize={15}>
          {tr(
            locale,
            '拖动蓝色或绿色顶点，观察面积变化。',
            '拖曳藍色或綠色頂點，觀察面積變化。',
            'Drag the blue or green dot to compare areas.',
            '青か緑の頂点を動かして面積の変化を見よう。',
          )}
        </text>
      </g>
    </g>
  )
}

export default function Proof({ a, b, revealed, interactive, onChange, locale = 'zh-CN' }: Props) {
  const id = useId()
  const drag = useRef<Drag | null>(null)
  const enabled = interactive && !!onChange
  const c = Math.sqrt(a * a + b * b)
  const unit = Math.min(514 / (a + 2 * b), 490 / (2 * a + b))
  const w = a * unit
  const h = b * unit
  const corner = Math.min(15, Math.min(w, h) * 0.17)
  const inset = Math.min(19, Math.min(w, h) * 0.225)
  const labelSize = Math.min(28, Math.min(w, h) * 0.402)

  function position(e: PointerEvent<SVGGElement>, leg: Leg) {
    const ctm = e.currentTarget.ownerSVGElement?.getScreenCTM()
    if (!ctm) return
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return leg === 'a' ? point.x : -point.y
  }

  function begin(e: PointerEvent<SVGGElement>, leg: Leg) {
    if (!enabled || !e.isPrimary || e.button !== 0 || drag.current) return
    const start = position(e, leg)
    if (start === undefined) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, leg, start, a, b, unit, value: leg === 'a' ? a : b }
  }

  function change(e: PointerEvent<SVGGElement>, commit: boolean) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    e.stopPropagation()
    if (e.type === 'pointermove' || e.type === 'pointerup') {
      const now = position(e, d.leg)
      if (now !== undefined) {
        // Use the scale at pickup, even as the diagram refits to the new sides.
        const start = d.leg === 'a' ? d.a : d.b
        d.value = snap(start + (now - d.start) / d.unit)
      }
    }
    if (commit) {
      drag.current = null
      if (e.currentTarget.hasPointerCapture(d.id)) e.currentTarget.releasePointerCapture(d.id)
    }
    onChange?.(d.leg === 'a' ? d.value : d.a, d.leg === 'b' ? d.value : d.b, commit)
  }

  function key(e: KeyboardEvent<SVGGElement>, leg: Leg) {
    if (!enabled || drag.current) return
    const value = leg === 'a' ? a : b
    const next = {
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      Home: 2,
      End: 8,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    e.stopPropagation()
    onChange?.(leg === 'a' ? snap(next) : a, leg === 'b' ? snap(next) : b, true)
  }

  function handle(leg: Leg) {
    const horizontal = leg === 'a'
    const color = horizontal ? blue : teal
    return (
      <g
        transform={horizontal ? `translate(${w} 0)` : `translate(0 ${-h})`}
        role={enabled ? 'slider' : undefined}
        tabIndex={enabled ? 0 : undefined}
        aria-label={tr(
          locale,
          `直角边 ${leg}`,
          `直角邊 ${leg}`,
          `Leg ${leg}`,
          `直角をはさむ辺 ${leg}`,
        )}
        aria-orientation={horizontal ? 'horizontal' : 'vertical'}
        aria-valuemin={2}
        aria-valuemax={8}
        aria-valuenow={horizontal ? a : b}
        style={
          enabled
            ? { touchAction: 'none', cursor: horizontal ? 'ew-resize' : 'ns-resize' }
            : undefined
        }
        onPointerDown={(e) => begin(e, leg)}
        onPointerMove={(e) => change(e, false)}
        onPointerUp={(e) => change(e, true)}
        onPointerCancel={(e) => change(e, true)}
        onLostPointerCapture={(e) => change(e, true)}
        onKeyDown={(e) => key(e, leg)}
        onClick={(e) => {
          if (enabled) e.stopPropagation()
        }}
      >
        <circle r={22} fill="transparent" />
        <circle r={14} fill={color} fillOpacity={0.14} />
        <circle r={9} stroke={color} strokeWidth={2} fill="#fff" />
        <circle r={5} fill={color} />
      </g>
    )
  }

  return (
    <g
      role="group"
      lang={locale}
      aria-labelledby={id}
      strokeLinejoin="round"
      strokeLinecap="round"
      style={{ userSelect: 'none' }}
      pointerEvents={enabled ? undefined : 'none'}
    >
      <desc id={id}>
        {tr(
          locale,
          `直角三角形的三边各有一个正方形，直角边 a 为 ${a}，直角边 b 为 ${b}。`,
          `直角三角形的三邊各有一個正方形，直角邊 a 為 ${a}，直角邊 b 為 ${b}。`,
          `A square on each side of a right triangle with legs a = ${a} and b = ${b}.`,
          `直角三角形の各辺に正方形があります。直角をはさむ辺の長さは a が ${a}、b が ${b} です。`,
        )}
      </desc>
      <g transform={`translate(${311 - w / 2} ${409 + h / 2})`}>
        <Square length={a} unit={unit} color={blue} transform="translate(0 0)" />
        <Square length={b} unit={unit} color={teal} transform={`translate(${-h} ${-h})`} />
        <Square
          length={c}
          unit={unit}
          color={gold}
          transform={`matrix(${a / c} ${b / c} ${b / c} ${-a / c} 0 ${-h})`}
        />
        <path d={`M0 0H${w}L0 ${-h}Z`} fill="#fff" />
        <path d={`M0 0H${w}`} stroke={blue} strokeWidth={3.2} />
        <path d={`M0 0V${-h}`} stroke={teal} strokeWidth={3.2} />
        <path d={`M0 ${-h}L${w} 0`} stroke={gold} strokeWidth={3.2} />
        <path d={`M0 ${-corner}H${corner}V0`} fill="none" stroke={muted} strokeWidth={1.7} />
        <circle r={4.4} fill={ink} stroke="#fff" strokeWidth={1.6} />
        <Area x={w / 2} y={w / 2} size={w} color={blue} halo="#ebeffd" value={a * a} />
        <Area x={-h / 2} y={-h / 2} size={h} color={teal} halo="#e5f5f3" value={b * b} />
        <Area
          x={(w + h) / 2}
          y={-(w + h) / 2}
          size={c * unit}
          color={gold}
          halo="#fdf4e8"
          value={revealed ? a * a + b * b : '?'}
        />
        <g
          fontFamily={math}
          fontSize={labelSize}
          fontStyle="italic"
          fontWeight={600}
          textAnchor="middle"
          paintOrder="stroke"
          strokeWidth={4}
          stroke="#fff"
        >
          <text x={w / 2} y={-inset + labelSize * 0.23} fill={blue}>
            a
          </text>
          <text x={inset} y={-h / 2 + labelSize * 0.32} fill={teal}>
            b
          </text>
          <text
            x={w / 2 + (21 * b) / c}
            y={-h / 2 - (21 * a) / c + labelSize * 0.23}
            fill={gold}
            stroke="#fdf4e8"
          >
            c
          </text>
        </g>
        {handle('a')}
        {handle('b')}
      </g>
      <Calculation a={a} b={b} revealed={revealed} locale={locale} />
    </g>
  )
}
