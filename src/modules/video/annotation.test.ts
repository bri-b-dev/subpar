import { calculateAngle } from './annotation'

describe('calculateAngle', () => {
  it('returns 90 for a right angle', () => {
    const vertex = { x: 0, y: 0 }
    const p1 = { x: 1, y: 0 }
    const p2 = { x: 0, y: 1 }
    expect(calculateAngle(p1, vertex, p2)).toBeCloseTo(90, 1)
  })

  it('returns 180 for a straight line', () => {
    const vertex = { x: 0, y: 0 }
    const p1 = { x: -1, y: 0 }
    const p2 = { x: 1, y: 0 }
    expect(calculateAngle(p1, vertex, p2)).toBeCloseTo(180, 1)
  })

  it('returns 0 when both arms point in the same direction', () => {
    const vertex = { x: 0, y: 0 }
    const p1 = { x: 1, y: 0 }
    const p2 = { x: 2, y: 0 }
    expect(calculateAngle(p1, vertex, p2)).toBeCloseTo(0, 1)
  })

  it('returns 0 when a point coincides with the vertex', () => {
    const vertex = { x: 5, y: 5 }
    expect(calculateAngle(vertex, vertex, { x: 10, y: 5 })).toBe(0)
  })

  it('returns 45 degrees for a 45-degree angle', () => {
    const vertex = { x: 0, y: 0 }
    const p1 = { x: 1, y: 0 }
    const p2 = { x: 1, y: 1 }
    expect(calculateAngle(p1, vertex, p2)).toBeCloseTo(45, 1)
  })
})
