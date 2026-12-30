import { memo, useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import {
  boardHeight,
  boardWidth,
  erased,
  eraserRadius,
  selection,
  strokePath,
  type Box,
  type Point,
  type Stroke,
} from './inkMath'

export type { Box, Stroke } from './inkMath'
export type Tool = 'select' | 'pen' | 'highlight' | 'eraser' | 'crop'

const Mark = memo(function Mark({ stroke }: { stroke: Stroke }) {
  const { points, width, color } = stroke
  if (!points.length) return null
  const alpha = /^#[0-9a-f]{8}$/i.test(color)
  const paint = alpha ? color.slice(0, 7) : color
  const opacity = alpha ? parseInt(color.slice(7), 16) / 255 : undefined
  if (points.length === 1) {
    return (
      <circle cx={points[0][0]} cy={points[0][1]} r={width / 2} fill={paint} fillOpacity={opacity} />
    )
  }
  return (
    <path
      d={strokePath(points)}
      fill="none"
      stroke={paint}
      strokeOpacity={opacity}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
})

export function Strokes({ strokes }: { strokes: Stroke[] }) {
  return (
    <g pointerEvents="none">
      {strokes.map((s) => (
        <Mark key={s.id} stroke={s} />
      ))}
    </g>
  )
}

const SavedStrokes = memo(Strokes)

function Marquee({ area }: { area: Box }) {
  const { x, y, w, h } = area
  if (!w || !h) return null
  return (
    <g pointerEvents="none">
      <path
        fill="#14243c"
        fillOpacity=".32"
        fillRule="evenodd"
        d={`M0 0H${boardWidth}V${boardHeight}H0ZM${x} ${y}h${w}v${h}h${-w}Z`}
      />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="white" strokeWidth="2" />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill="none"
        stroke="#155bb3"
        strokeWidth="2"
        strokeDasharray="7 5"
      />
    </g>
  )
}

type Input = PointerEvent<SVGRectElement>
type Gesture = {
  id: number
  node: SVGRectElement
  start: Point
  last: Point
  removed: Set<string>
  stroke?: Stroke
}
type Preview = { stroke?: Stroke; area?: Box; tip?: Point; remaining?: Stroke[] }
type Props = {
  strokes: Stroke[]
  onChange: (ss: Stroke[]) => void
  tool: Tool
  color: string
  onCrop: (b: Box) => void
  box?: Box
}

function boardPoint(event: MouseEvent, matrix: DOMMatrix): Point {
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix)
  return [
    Math.max(0, Math.min(boardWidth, Math.round(x * 4) / 4)),
    Math.max(0, Math.min(boardHeight, Math.round(y * 4) / 4)),
  ]
}

export default function Ink({ strokes, onChange, tool, color, onCrop, box }: Props) {
  const layer = useRef<SVGGElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const frame = useRef<number | null>(null)
  const [preview, setPreview] = useState<Preview>()

  const reset = useCallback(() => {
    const active = gesture.current
    gesture.current = null
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    if (active?.node.hasPointerCapture(active.id)) active.node.releasePointerCapture(active.id)
    setPreview(undefined)
  }, [])

  useLayoutEffect(() => {
    if (tool === 'select') return
    // Chromium negotiates native touch scrolling at the outer SVG. A
    // touch-action rule on the hit rectangle alone can still cancel strokes.
    const svg = layer.current?.ownerSVGElement
    const previousTouch = svg?.style.touchAction ?? ''
    if (svg) svg.style.touchAction = 'none'
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') reset()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('blur', reset)
    return () => {
      if (svg?.style.touchAction === 'none') svg.style.touchAction = previousTouch
      window.removeEventListener('keydown', key)
      window.removeEventListener('blur', reset)
      reset()
    }
  }, [tool, reset])

  function drawPreview(active: Gesture) {
    if (frame.current !== null) return
    frame.current = requestAnimationFrame(() => {
      frame.current = null
      if (active.stroke) {
        setPreview({ stroke: { ...active.stroke, points: active.stroke.points.slice() } })
      } else if (tool === 'crop') {
        setPreview({ area: selection(active.start, active.last) })
      } else {
        setPreview({ tip: active.last, remaining: strokes.filter((s) => !active.removed.has(s.id)) })
      }
    })
  }

  function sample(active: Gesture, point: Point) {
    const [x, y] = active.last
    if (active.stroke) {
      if (Math.hypot(x - point[0], y - point[1]) < 0.75) return
      active.stroke.points.push(point)
    } else if (tool === 'eraser') {
      for (const stroke of strokes) {
        if (!active.removed.has(stroke.id) && erased(stroke, active.last, point)) {
          active.removed.add(stroke.id)
        }
      }
    }
    active.last = point
  }

  function begin(e: Input) {
    if (gesture.current || !e.isPrimary || e.button !== 0) return
    const matrix = e.currentTarget.ownerSVGElement?.getScreenCTM()
    if (!matrix) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const start = boardPoint(e.nativeEvent, matrix.inverse())
    const active: Gesture = {
      id: e.pointerId,
      node: e.currentTarget,
      start,
      last: start,
      removed: new Set(),
    }
    if (tool === 'pen' || tool === 'highlight') {
      active.stroke = {
        id: crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2),
        color: tool === 'highlight' ? color + '66' : color,
        width: tool === 'highlight' ? 23 : 3.5,
        points: [start],
      }
    }
    gesture.current = active
    sample(active, start)
    drawPreview(active)
  }

  function move(e: Input) {
    const active = gesture.current
    if (active ? active.id !== e.pointerId : tool !== 'eraser' || !e.isPrimary) return
    const inverse = e.currentTarget.ownerSVGElement?.getScreenCTM()?.inverse()
    if (!inverse) return
    if (!active) {
      setPreview({ tip: boardPoint(e.nativeEvent, inverse) })
      return
    }
    for (const event of e.nativeEvent.getCoalescedEvents?.() ?? []) {
      sample(active, boardPoint(event, inverse))
    }
    sample(active, boardPoint(e.nativeEvent, inverse))
    drawPreview(active)
  }

  function finish(e: Input) {
    const active = gesture.current
    if (active?.id !== e.pointerId) return
    const inverse = e.currentTarget.ownerSVGElement?.getScreenCTM()?.inverse()
    if (inverse) sample(active, boardPoint(e.nativeEvent, inverse))
    // Only pointer-up commits. Cancelled gestures never enter undo history.
    reset()
    if (active.stroke) onChange([...strokes, active.stroke])
    else if (tool === 'crop') {
      const area = selection(active.start, active.last)
      if (area.w >= 3 && area.h >= 3) onCrop(area)
    } else if (active.removed.size) {
      onChange(strokes.filter((s) => !active.removed.has(s.id)))
    }
  }

  function cancel(e: Input) {
    if (gesture.current?.id === e.pointerId) reset()
  }

  const area = preview?.area ?? box
  return (
    <g ref={layer} pointerEvents={tool === 'select' ? 'none' : undefined}>
      <SavedStrokes strokes={preview?.remaining ?? strokes} />
      {tool !== 'select' && (
        <g data-ui="ink">
          <rect
            width={boardWidth}
            height={boardHeight}
            fill="transparent"
            pointerEvents="all"
            style={{ touchAction: 'none', userSelect: 'none', cursor: 'crosshair' }}
            onPointerDown={begin}
            onPointerMove={move}
            onPointerUp={finish}
            onPointerCancel={cancel}
            onLostPointerCapture={cancel}
            onPointerLeave={() => {
              if (!gesture.current) setPreview(undefined)
            }}
          />
          <g pointerEvents="none">
            {preview?.stroke && <Mark stroke={preview.stroke} />}
            {tool === 'crop' && area && <Marquee area={area} />}
            {tool === 'eraser' && preview?.tip && (
              <circle
                cx={preview.tip[0]}
                cy={preview.tip[1]}
                r={eraserRadius}
                fill="white"
                fillOpacity=".66"
                stroke="#364761"
                strokeWidth="1.5"
              />
            )}
          </g>
        </g>
      )}
    </g>
  )
}
