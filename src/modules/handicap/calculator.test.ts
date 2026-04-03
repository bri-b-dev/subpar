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
})
