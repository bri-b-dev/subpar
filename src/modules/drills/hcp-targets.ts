import type { HcpTarget } from '@/types'

export function resolveHcpTarget(
  hcpTargets: Record<string, HcpTarget>,
  handicapIndex: number
): HcpTarget | null {
  // Keys use "HIGH-LOW" format (e.g. "54-27" means HI between 27 and 54 inclusive)
  // Note: negative HIs (scratch/plus players) are not supported by this parser
  for (const [range, target] of Object.entries(hcpTargets)) {
    const [highStr, lowStr] = range.split('-')
    const high = Number(highStr)
    const low = Number(lowStr)
    if (handicapIndex >= low && handicapIndex <= high) {
      return target
    }
  }
  return null
}

export function formatTarget(target: HcpTarget, unit = ''): string {
  if (typeof target === 'number') {
    return unit ? `${target} ${unit}` : String(target)
  }
  if (Array.isArray(target)) {
    const min = Math.min(...target)
    const max = Math.max(...target)
    const range = `${min}–${max}`
    return unit ? `${range} ${unit}` : range
  }
  // qualitative: { radius: string }
  return target.radius
}
