export type Point = { x: number; y: number }
export type StrokeType = 'freehand' | 'line' | 'angle' | 'circle'

export interface Stroke {
  type: StrokeType
  points: Point[]
  color: string
}

export function calculateAngle(p1: Point, vertex: Point, p2: Point): number {
  const v1 = { x: p1.x - vertex.x, y: p1.y - vertex.y }
  const v2 = { x: p2.x - vertex.x, y: p2.y - vertex.y }
  const dot = v1.x * v2.x + v1.y * v2.y
  const mag1 = Math.sqrt(v1.x ** 2 + v1.y ** 2)
  const mag2 = Math.sqrt(v2.x ** 2 + v2.y ** 2)
  if (mag1 === 0 || mag2 === 0) return 0
  const cosTheta = Math.max(-1, Math.min(1, dot / (mag1 * mag2)))
  return (Math.acos(cosTheta) * 180) / Math.PI
}

export const PRESET_COLORS = ['#ffffff', '#ffff00', '#ff0000', '#00cc00', '#3399ff', '#ff8800']
export const STROKE_WIDTH = 2
