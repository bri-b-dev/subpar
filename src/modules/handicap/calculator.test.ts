import {
  computeScoreDifferential,
  computeHandicapIndex,
  applyCap,
} from './calculator'

describe('computeScoreDifferential', () => {
  it('calculates differential correctly', () => {
    const result = computeScoreDifferential(92, 72.4, 125)
    expect(result).toBeCloseTo(17.7, 1)
  })

  it('rounds to 1 decimal place', () => {
    const result = computeScoreDifferential(85, 70.1, 113)
    expect(Number.isInteger(result * 10)).toBe(true)
  })
})

describe('computeHandicapIndex', () => {
  it('returns 54.0 for empty rounds', () => {
    expect(computeHandicapIndex([])).toBe(54.0)
  })

  it('returns 54.0 for fewer than 3 rounds', () => {
    expect(computeHandicapIndex([{ scoreDifferential: 22.4 }])).toBe(54.0)
    expect(computeHandicapIndex([{ scoreDifferential: 10 }, { scoreDifferential: 15 }])).toBe(54.0)
  })

  it('uses lowest 8 differentials for 20 rounds', () => {
    const differentials = [30, 28, 25, 22, 20, 18, 15, 14, 13, 12, 11, 10, 10, 9, 8, 8, 7, 6, 5, 4]
    const rounds = differentials.map(d => ({ scoreDifferential: d }))
    const result = computeHandicapIndex(rounds)
    // best 8: 4,5,6,7,8,8,9,10 → avg = 7.125, adjustment 0 → truncated = 7.1
    expect(result).toBeCloseTo(7.1, 1)
  })

  it('never returns a value above 54.0', () => {
    const rounds = Array(20).fill({ scoreDifferential: 80 })
    expect(computeHandicapIndex(rounds)).toBeLessThanOrEqual(54.0)
  })

  it('applies -2.0 adjustment for 3 rounds (uses best 1)', () => {
    // best 1 differential = 10.0, adjustment = -2.0 → HI = 8.0
    const rounds = [
      { scoreDifferential: 10.0 },
      { scoreDifferential: 20.0 },
      { scoreDifferential: 30.0 },
    ]
    const result = computeHandicapIndex(rounds)
    expect(result).toBeCloseTo(8.0, 1)
  })

  it('uses only the last 20 rounds when more are provided', () => {
    // 25 rounds: first 5 have high differentials (should be ignored), last 20 have low ones
    const ignored = Array(5).fill({ scoreDifferential: 50 })
    const recent = Array(20).fill({ scoreDifferential: 10 })
    const rounds = [...ignored, ...recent]
    // With 20 low differentials: best 8 = 10.0 each, avg = 10.0, adj = 0 → HI = 10.0
    const result = computeHandicapIndex(rounds)
    expect(result).toBeCloseTo(10.0, 1)
  })
})

describe('applyCap', () => {
  it('allows unrestricted decreases', () => {
    expect(applyCap(10.0, 15.0)).toBeCloseTo(10.0)
  })

  it('applies soft cap for increases between 3 and 5', () => {
    expect(applyCap(14.0, 10.0)).toBeCloseTo(13.5)
  })

  it('applies hard cap at +5 above recent low', () => {
    expect(applyCap(20.0, 10.0)).toBeCloseTo(15.0)
  })

  it('does not cap when increase is exactly 3', () => {
    expect(applyCap(13.0, 10.0)).toBeCloseTo(13.0)
  })

  it('applies soft cap when increase is exactly 5', () => {
    // increase = 5 → soft cap: recentLow + 3 + (5-3)*0.5 = 10 + 3 + 1 = 14.0
    expect(applyCap(15.0, 10.0)).toBeCloseTo(14.0)
  })
})
