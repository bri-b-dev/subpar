import { resolveHcpTarget, formatTarget } from './hcp-targets'
import type { HcpTarget } from '@/types'

const numericTargets: Record<string, HcpTarget> = {
  '54-27': 6,
  '26-12': 8,
  '11-0': 10,
}

const arrayTargets: Record<string, HcpTarget> = {
  '54-27': [3, 4, 5],
  '26-12': [7, 8, 9],
  '11-0': [10, 12, 15],
}

const qualitativeTargets: Record<string, HcpTarget> = {
  '54-27': { radius: '≤ 8 m' },
  '11-0': { radius: '≤ 3 m' },
}

describe('resolveHcpTarget', () => {
  it('resolves for high handicap player', () => {
    expect(resolveHcpTarget(numericTargets, 36)).toBe(6)
  })

  it('resolves for mid handicap player', () => {
    expect(resolveHcpTarget(numericTargets, 18)).toBe(8)
  })

  it('resolves for low handicap player', () => {
    expect(resolveHcpTarget(numericTargets, 5)).toBe(10)
  })

  it('resolves at exact upper boundary', () => {
    expect(resolveHcpTarget(numericTargets, 27)).toBe(6)
  })

  it('resolves at exact lower boundary', () => {
    expect(resolveHcpTarget(numericTargets, 26)).toBe(8)
  })

  it('resolves at HI = 0', () => {
    expect(resolveHcpTarget(numericTargets, 0)).toBe(10)
  })

  it('returns null when no range matches', () => {
    expect(resolveHcpTarget(numericTargets, 55)).toBeNull()
  })

  it('resolves array targets', () => {
    expect(resolveHcpTarget(arrayTargets, 36)).toEqual([3, 4, 5])
  })

  it('resolves qualitative targets', () => {
    expect(resolveHcpTarget(qualitativeTargets, 36)).toEqual({ radius: '≤ 8 m' })
  })
})

describe('formatTarget', () => {
  it('formats a number target', () => {
    expect(formatTarget(8, 'Treffer')).toBe('8 Treffer')
  })

  it('formats a number target without unit', () => {
    expect(formatTarget(8, '')).toBe('8')
  })

  it('formats an array target as min–max range', () => {
    expect(formatTarget([7, 8, 9], 'Treffer')).toBe('7–9 Treffer')
  })

  it('formats an array target without unit', () => {
    expect(formatTarget([7, 8, 9])).toBe('7–9')
  })

  it('formats a qualitative target (ignores unit)', () => {
    expect(formatTarget({ radius: '≤ 8 m' }, 'ignored')).toBe('≤ 8 m')
  })
})
