import { getDrills, getDrillById, getDrillsByCategory, searchDrills } from './library'

describe('getDrills', () => {
  it('returns a non-empty array of drills', () => {
    const drills = getDrills()
    expect(drills.length).toBeGreaterThan(0)
  })

  it('each drill has required fields', () => {
    getDrills().forEach(drill => {
      expect(drill.id).toBeTruthy()
      expect(drill.title).toBeTruthy()
      expect(drill.category).toBeTruthy()
      expect(drill.hcpTargets).toBeDefined()
      expect(drill.metric).toBeDefined()
    })
  })
})

describe('getDrillById', () => {
  it('returns the drill with matching id', () => {
    const drills = getDrills()
    const first = drills[0]
    expect(getDrillById(first.id)).toEqual(first)
  })

  it('returns null for unknown id', () => {
    expect(getDrillById('nonexistent_drill_id')).toBeNull()
  })
})

describe('getDrillsByCategory', () => {
  it('filters by Putting category', () => {
    const putting = getDrillsByCategory('Putting')
    expect(putting.length).toBeGreaterThan(0)
    putting.forEach(d => expect(d.category).toBe('Putting'))
  })

  it('filters by Chipping category', () => {
    const chipping = getDrillsByCategory('Chipping')
    expect(chipping.length).toBeGreaterThan(0)
    chipping.forEach(d => expect(d.category).toBe('Chipping'))
  })
})

describe('searchDrills', () => {
  it('returns all drills for empty query', () => {
    expect(searchDrills('').length).toBe(getDrills().length)
  })

  it('matches by title (case-insensitive)', () => {
    const results = searchDrills('putt')
    expect(results.length).toBeGreaterThan(0)
  })

  it('returns empty array for no match', () => {
    expect(searchDrills('xyznonexistentquery123').length).toBe(0)
  })
})
