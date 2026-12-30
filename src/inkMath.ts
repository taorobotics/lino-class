export type Point = [number, number]
export type Stroke = { id: string; color: string; width: number; points: Point[] }
export type Box = { x: number; y: number; w: number; h: number }

export const boardWidth = 1080
export const boardHeight = 720
export const eraserRadius = 14

export function selection(a: Point, b: Point): Box {
  return {
    x: Math.min(a[0], b[0]),
    y: Math.min(a[1], b[1]),
    w: Math.abs(b[0] - a[0]),
    h: Math.abs(b[1] - a[1]),
  }
}

// Quadratic segments share a tangent at each midpoint. The two ends
// stay exactly under the pen, even when the pointer reports few samples.
function midpoint(a: Point, b: Point): Point {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
}

export function strokePath(points: Point[]) {
  if (!points.length) return ''
  let path = 'M' + points[0]
  for (let i = 1; i < points.length - 1; i++) {
    path += 'Q' + points[i] + ' ' + midpoint(points[i], points[i + 1])
  }
  return path + 'L' + points[points.length - 1]
}

// Only erasing needs flattened curves. Subdivide in proportion to curvature
// so the maximum deviation from the SVG is at most half a board unit.
function flatten(points: Point[]) {
  if (points.length < 3) return points
  const line = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const [ax, ay] = line[line.length - 1]
    const [cx, cy] = points[i]
    const end = midpoint(points[i], points[i + 1])
    const bend = Math.hypot(ax - 2 * cx + end[0], ay - 2 * cy + end[1])
    const steps = Math.ceil(Math.sqrt(bend / 2))
    for (let j = 1; j < steps; j++) {
      const t = j / steps,
        u = 1 - t
      line.push([
        u * u * ax + 2 * u * t * cx + t * t * end[0],
        u * u * ay + 2 * u * t * cy + t * t * end[1],
      ])
    }
    line.push(end)
  }
  line.push(points[points.length - 1])
  return line
}

function side(a: Point, b: Point, p: Point) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
}

function distanceSquared(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const x = p[0] - a[0],
    y = p[1] - a[1]
  const length = dx * dx + dy * dy
  const t = length ? Math.min(1, Math.max(0, (x * dx + y * dy) / length)) : 0
  return (x - t * dx) ** 2 + (y - t * dy) ** 2
}

// A sweep is a capsule, including when the eraser only taps once. Test
// crossings as well as endpoints so a fast move cannot skip a thin stroke.
const outlines = new WeakMap<Stroke, Point[]>()
export function erased(stroke: Stroke, from: Point, to: Point): boolean {
  let line = outlines.get(stroke)
  if (!line) {
    line = flatten(stroke.points)
    outlines.set(stroke, line)
  }
  const r = eraserRadius + stroke.width / 2
  const r2 = r * r
  const left = Math.min(from[0], to[0]) - r,
    right = Math.max(from[0], to[0]) + r
  const top = Math.min(from[1], to[1]) - r,
    bottom = Math.max(from[1], to[1]) + r
  if (line.length === 1) return distanceSquared(line[0], from, to) <= r2
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i]
    if (
      Math.max(a[0], b[0]) < left ||
      Math.min(a[0], b[0]) > right ||
      Math.max(a[1], b[1]) < top ||
      Math.min(a[1], b[1]) > bottom
    )
      continue
    if (
      (side(a, b, from) * side(a, b, to) < 0 && side(from, to, a) * side(from, to, b) < 0) ||
      distanceSquared(a, from, to) <= r2 ||
      distanceSquared(b, from, to) <= r2 ||
      distanceSquared(from, a, b) <= r2 ||
      distanceSquared(to, a, b) <= r2
    )
      return true
  }
  return false
}
