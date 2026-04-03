// Ported from github.com/bri-b-dev/handycap/blob/main/src/utils/calculations.ts
// WHS/DGV handicap calculation

export interface RoundForCalc {
  scoreDifferential: number
}

const BEST_DIFFERENTIAL_COUNT: Record<number, number> = {
  3: 1, 4: 1, 5: 1,
  6: 2, 7: 2, 8: 2,
  9: 3, 10: 3, 11: 3,
  12: 4, 13: 4, 14: 4,
  15: 5, 16: 5,
  17: 6, 18: 6,
  19: 7,
  20: 8,
}

const ADJUSTMENT_FACTORS = [-2.0, -1.0, -0.5, 0, 0, 0, 0, 0]

export function computeScoreDifferential(
  grossScore: number,
  courseRating: number,
  slope: number
): number {
  const raw = (113 / slope) * (grossScore - courseRating)
  return Math.round(raw * 10) / 10
}

export function computeHandicapIndex(rounds: RoundForCalc[]): number {
  if (rounds.length < 3) return 54.0

  const count = Math.min(rounds.length, 20)
  const recentRounds = [...rounds].slice(-20)
  const bestCount = BEST_DIFFERENTIAL_COUNT[count] ?? 8

  const sorted = recentRounds
    .map(r => r.scoreDifferential)
    .sort((a, b) => a - b)

  const best = sorted.slice(0, bestCount)
  const avg = best.reduce((sum, d) => sum + d, 0) / best.length
  const adjustment = ADJUSTMENT_FACTORS[bestCount - 1] ?? 0
  const hi = avg + adjustment

  const truncated = Math.floor(hi * 10) / 10
  return Math.min(54.0, truncated)
}

export function applyCap(rawHI: number, recentLow: number): number {
  const increase = rawHI - recentLow
  if (increase <= 3) return rawHI
  if (increase <= 5) return recentLow + 3 + (increase - 3) * 0.5
  return recentLow + 5
}
