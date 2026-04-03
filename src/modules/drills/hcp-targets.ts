import type { HcpTarget } from '@/types'

export function resolveHcpTarget(
  hcpTargets: Record<string, HcpTarget>,
  handicapIndex: number
): HcpTarget | null {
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

export function formatTarget(target: HcpTarget, unit: string): string {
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
