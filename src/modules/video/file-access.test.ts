import { filterVideoFiles, sortByNewest, VideoFile } from './file-access'

describe('filterVideoFiles', () => {
  it('keeps .mp4 and .mov files (case-insensitive)', () => {
    const result = filterVideoFiles(['swing.mp4', 'round.MOV', 'photo.jpg', 'data.txt', 'clip.MP4'])
    expect(result).toEqual(['swing.mp4', 'round.MOV', 'clip.MP4'])
  })

  it('returns empty array when no video files', () => {
    expect(filterVideoFiles(['a.jpg', 'b.txt', 'c.png'])).toEqual([])
  })

  it('returns empty array for empty input', () => {
    expect(filterVideoFiles([])).toEqual([])
  })
})

describe('sortByNewest', () => {
  it('sorts files with newest modificationTime first', () => {
    const files: VideoFile[] = [
      { name: 'old.mp4', uri: '/old.mp4', modificationTime: 1000 },
      { name: 'new.mp4', uri: '/new.mp4', modificationTime: 3000 },
      { name: 'mid.mp4', uri: '/mid.mp4', modificationTime: 2000 },
    ]
    const sorted = sortByNewest(files)
    expect(sorted.map(f => f.name)).toEqual(['new.mp4', 'mid.mp4', 'old.mp4'])
  })

  it('does not mutate the original array', () => {
    const files: VideoFile[] = [
      { name: 'a.mp4', uri: '/a.mp4', modificationTime: 2000 },
      { name: 'b.mp4', uri: '/b.mp4', modificationTime: 1000 },
    ]
    const original = [...files]
    sortByNewest(files)
    expect(files).toEqual(original)
  })
})
