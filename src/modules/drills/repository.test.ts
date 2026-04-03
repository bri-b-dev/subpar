import { createSession, getSessionsByUser, getSessionsForDrill } from './repository'
import type { TrainingSession } from '@/types'

const mockDb = {
  runAsync: jest.fn().mockResolvedValue({ lastInsertRowId: 1, changes: 1 }),
  getAllAsync: jest.fn().mockResolvedValue([]),
  getFirstAsync: jest.fn().mockResolvedValue(null),
  execAsync: jest.fn().mockResolvedValue(undefined),
}

jest.mock('@/db/client', () => ({
  getDb: jest.fn(() => Promise.resolve(mockDb)),
}))

beforeEach(() => {
  mockDb.runAsync.mockClear()
  mockDb.getAllAsync.mockClear()
  mockDb.getFirstAsync.mockClear()
})

const session: TrainingSession = {
  id: 'session-abc',
  userId: 'user-1',
  date: '2026-04-03',
  durationMin: 30,
  type: 'drill',
  drillTemplateId: 'putting_comfort_zone',
  resultValue: 8,
  hcpAtSession: 18.4,
  feeling: 4,
  notes: 'Great session',
}

describe('createSession', () => {
  it('inserts session into DB with correct SQL', async () => {
    await createSession(session)
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO training_sessions'),
      expect.arrayContaining(['session-abc', 'user-1', '2026-04-03'])
    )
  })

  it('stores resultValue as string', async () => {
    await createSession(session)
    const callArgs = mockDb.runAsync.mock.calls[0][1] as unknown[]
    const resultValueIndex = 6 // 7th param: result_value
    expect(typeof callArgs[resultValueIndex]).toBe('string')
  })

  it('stores null for optional fields when missing', async () => {
    const minimal: TrainingSession = {
      id: 'session-min',
      userId: 'user-1',
      date: '2026-04-03',
      durationMin: 0,
      type: 'free',
      feeling: 3,
    }
    await createSession(minimal)
    const callArgs = mockDb.runAsync.mock.calls[0][1] as unknown[]
    expect(callArgs).toContain(null) // drillTemplateId, resultValue, hcpAtSession, notes, syncedAt
  })
})

describe('getSessionsByUser', () => {
  it('queries sessions ordered by date DESC', async () => {
    await getSessionsByUser('user-1')
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining('ORDER BY date DESC'),
      ['user-1']
    )
  })

  it('maps DB rows to TrainingSession objects', async () => {
    mockDb.getAllAsync.mockResolvedValueOnce([{
      id: 'session-abc',
      user_id: 'user-1',
      date: '2026-04-03',
      duration_min: 30,
      type: 'drill',
      drill_template_id: 'putting_comfort_zone',
      result_value: '8',
      hcp_at_session: 18.4,
      feeling: 4,
      notes: 'Great session',
      synced_at: null,
    }])
    const sessions = await getSessionsByUser('user-1')
    expect(sessions).toHaveLength(1)
    expect(sessions[0].id).toBe('session-abc')
    expect(sessions[0].resultValue).toBe(8) // parsed back to number
    expect(sessions[0].syncedAt).toBeUndefined()
  })

  it('keeps string resultValue as string when non-numeric', async () => {
    mockDb.getAllAsync.mockResolvedValueOnce([{
      id: 'session-str',
      user_id: 'user-1',
      date: '2026-04-03',
      duration_min: 20,
      type: 'drill',
      drill_template_id: null,
      result_value: 'close',  // qualitative result
      hcp_at_session: null,
      feeling: 3,
      notes: null,
      synced_at: null,
    }])
    const sessions = await getSessionsByUser('user-1')
    expect(sessions[0].resultValue).toBe('close')
  })
})

describe('getSessionsForDrill', () => {
  it('filters by drill_template_id', async () => {
    await getSessionsForDrill('user-1', 'putting_comfort_zone')
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining('drill_template_id = ?'),
      ['user-1', 'putting_comfort_zone']
    )
  })
})
