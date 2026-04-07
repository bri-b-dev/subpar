import * as FileSystem from 'expo-file-system'
import * as IntentLauncher from 'expo-intent-launcher'
import { Platform } from 'react-native'

export const VIDEO_EXTENSIONS = ['.mp4', '.mov']

export function filterVideoFiles(filenames: string[]): string[] {
  return filenames.filter(name =>
    VIDEO_EXTENSIONS.some(ext => name.toLowerCase().endsWith(ext))
  )
}

export type VideoFile = {
  name: string
  uri: string
  modificationTime: number
}

export function sortByNewest(files: VideoFile[]): VideoFile[] {
  return [...files].sort((a, b) => b.modificationTime - a.modificationTime)
}

export async function checkManageExternalStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true

  try {
    await FileSystem.readDirectoryAsync('/sdcard/Android/')
    return true
  } catch {
    return false
  }
}

export async function requestManageExternalStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false

  await IntentLauncher.startActivityAsync(
    'android.settings.MANAGE_ALL_FILES_ACCESS_PERMISSION'
  )
  return true
}

export async function listVideos(folderPath: string): Promise<VideoFile[]> {
  const filenames = await FileSystem.readDirectoryAsync(folderPath)
  const videoNames = filterVideoFiles(filenames)
  const files = await Promise.all(
    videoNames.map(async name => {
      const uri = `${folderPath}/${name}`
      const info = await FileSystem.getInfoAsync(uri)
      return {
        name,
        uri,
        modificationTime:
          info.exists && !info.isDirectory ? ((info as any).modificationTime ?? 0) : 0,
      }
    })
  )
  return sortByNewest(files)
}
