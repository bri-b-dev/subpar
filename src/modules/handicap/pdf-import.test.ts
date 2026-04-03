import { parseRoundsFromText, isWebPlatform } from './pdf-import'

describe('parseRoundsFromText', () => {
  const sampleText = `
  01.04.2026 12345 Golf Club Musterstadt 18 H 0,0 17,7
  72,4 / 125 / 20,6 / 92
  15.03.2026 12345 Another Club 18 H 0,0 15,2
  71,8 / 120 / 21,0 / 89
  `

  it('parses rounds from DGV text format', () => {
    const rounds = parseRoundsFromText(sampleText)
    expect(rounds.length).toBeGreaterThan(0)
  })

  it('converts date from DD.MM.YYYY to YYYY-MM-DD', () => {
    const rounds = parseRoundsFromText(sampleText)
    expect(rounds[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('extracts score differential correctly', () => {
    const rounds = parseRoundsFromText(sampleText)
    expect(rounds[0].scoreDifferential).toBeCloseTo(17.7, 1)
  })

  it('extracts course rating and slope', () => {
    const rounds = parseRoundsFromText(sampleText)
    expect(rounds[0].courseRating).toBeCloseTo(72.4, 1)
    expect(rounds[0].slope).toBe(125)
  })

  it('returns empty array for empty input', () => {
    expect(parseRoundsFromText('')).toEqual([])
  })

  it('returns empty array when no valid rounds found', () => {
    expect(parseRoundsFromText('some random text\nno golf data here')).toEqual([])
  })
})

describe('isWebPlatform', () => {
  it('returns a boolean', () => {
    expect(typeof isWebPlatform()).toBe('boolean')
  })
})
