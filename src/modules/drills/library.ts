import type { DrillTemplate, DrillCategory } from '@/types'

// drills.json is bundled at build time as a static asset
// eslint-disable-next-line @typescript-eslint/no-require-imports
const rawData = require('../../../assets/drills/drills.json') as Array<
  Omit<DrillTemplate, 'hcpTargets'> & { metric: DrillTemplate['metric'] }
>

// Surface metric.hcpTargets at the top level for convenience (empty object if drill has no targets)
const drillData: DrillTemplate[] = rawData.map(d => ({
  ...d,
  hcpTargets: d.metric.hcpTargets ?? {},
}))

export function getDrills(): DrillTemplate[] {
  return drillData
}

export function getDrillById(id: string): DrillTemplate | null {
  return drillData.find(d => d.id === id) ?? null
}

export function getDrillsByCategory(category: DrillCategory): DrillTemplate[] {
  return drillData.filter(d => d.category === category)
}

export function searchDrills(query: string): DrillTemplate[] {
  if (!query.trim()) return drillData
  const q = query.toLowerCase()
  return drillData.filter(d =>
    d.title.toLowerCase().includes(q) ||
    d.tags.some(tag => tag.toLowerCase().includes(q)) ||
    d.category.toLowerCase().includes(q)
  )
}
