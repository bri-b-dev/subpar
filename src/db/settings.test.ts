import { getSetting, setSetting } from './settings'
import { getDb } from './client'

jest.mock('./client')
const mockGetDb = getDb as jest.MockedFunction<typeof getDb>

const mockDb = {
  getFirstAsync: jest.fn(),
  runAsync: jest.fn(),
}

beforeEach(() => {
  jest.clearAllMocks()
  mockGetDb.mockResolvedValue(mockDb as any)
})

describe('getSetting', () => {
  it('returns null when key not found', async () => {
    mockDb.getFirstAsync.mockResolvedValue(null)
    expect(await getSetting('missing')).toBeNull()
    expect(mockDb.getFirstAsync).toHaveBeenCalledWith(
      'SELECT value FROM settings WHERE key = ?',
      ['missing']
    )
  })

  it('returns value when key exists', async () => {
    mockDb.getFirstAsync.mockResolvedValue({ value: '/sdcard/test' })
    expect(await getSetting('garmin_video_path')).toBe('/sdcard/test')
  })
})

describe('setSetting', () => {
  it('inserts or replaces the setting', async () => {
    mockDb.runAsync.mockResolvedValue(undefined)
    await setSetting('garmin_video_path', '/sdcard/test')
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      ['garmin_video_path', '/sdcard/test']
    )
  })
})
