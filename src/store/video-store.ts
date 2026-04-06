import { create } from 'zustand'
import { getSetting, setSetting } from '@/db/settings'

interface VideoStore {
  folderPath: string | null
  hasPermission: boolean
  isLoaded: boolean
  load: () => Promise<void>
  setFolderPath: (path: string) => Promise<void>
  setHasPermission: (v: boolean) => void
}

export const useVideoStore = create<VideoStore>((set) => ({
  folderPath: null,
  hasPermission: false,
  isLoaded: false,

  load: async () => {
    const path = await getSetting('garmin_video_path')
    set({ folderPath: path, isLoaded: true })
  },

  setFolderPath: async (path) => {
    await setSetting('garmin_video_path', path)
    set({ folderPath: path })
  },

  setHasPermission: (v) => set({ hasPermission: v }),
}))
