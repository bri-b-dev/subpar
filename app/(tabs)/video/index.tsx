import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, Pressable, TextInput, StyleSheet,
} from 'react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { useVideoStore } from '@/store/video-store'
import {
  checkManageExternalStoragePermission,
  requestManageExternalStoragePermission,
  listVideos,
  VideoFile,
} from '@/modules/video/file-access'

const DEFAULT_GARMIN_PATH = '/sdcard/Android/obb/com.garmin.android.apps.golf'

export default function VideoListScreen() {
  const router = useRouter()
  const { folderPath, hasPermission, isLoaded, load, setFolderPath, setHasPermission } = useVideoStore()
  const [videos, setVideos] = useState<VideoFile[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [editPath, setEditPath] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, [])

  // Re-check permission each time the screen gains focus (user may have just granted it)
  useFocusEffect(useCallback(() => {
    checkManageExternalStoragePermission().then(setHasPermission)
  }, []))

  useEffect(() => {
    if (!isLoaded || !hasPermission) {
      setVideos([])
      return
    }
    const path = folderPath ?? DEFAULT_GARMIN_PATH
    setError(null)
    listVideos(path)
      .then(setVideos)
      .catch(e => setError(`Ordner nicht gefunden: ${(e as Error).message}`))
  }, [hasPermission, folderPath, isLoaded])

  const handleSavePath = async () => {
    await setFolderPath(editPath.trim())
    setIsEditing(false)
    setError(null)
  }

  if (!isLoaded) return null

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Videos</Text>
        <Text style={styles.info}>
          Zum Zugriff auf Garmin-Videos wird die Berechtigung „Alle Dateien verwalten" benötigt.
        </Text>
        <Pressable style={styles.button} onPress={requestManageExternalStoragePermission}>
          <Text style={styles.buttonText}>Zugriff einrichten</Text>
        </Pressable>
      </View>
    )
  }

  const activePath = folderPath ?? DEFAULT_GARMIN_PATH

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Videos</Text>

      {isEditing ? (
        <View style={styles.editRow}>
          <TextInput
            style={styles.input}
            value={editPath}
            onChangeText={setEditPath}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Pressable style={styles.smallButton} onPress={handleSavePath}>
            <Text style={styles.buttonText}>OK</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={() => { setEditPath(activePath); setIsEditing(true) }}>
          <Text style={styles.pathText}>📁 {activePath}</Text>
        </Pressable>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      {!error && videos.length === 0 && (
        <Text style={styles.empty}>Keine Videos gefunden.</Text>
      )}

      <FlatList
        data={videos}
        keyExtractor={v => v.uri}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: '/video/player',
                params: { uri: encodeURIComponent(item.uri) },
              })
            }
          >
            <Text style={styles.cardName}>{item.name}</Text>
            <Text style={styles.cardDate}>
              {new Date(item.modificationTime * 1000).toLocaleDateString('de-DE')}
            </Text>
          </Pressable>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 16 },
  info: { color: '#a0c080', marginBottom: 24, lineHeight: 22 },
  button: { backgroundColor: '#4a9040', borderRadius: 12, padding: 16, alignItems: 'center' },
  smallButton: { backgroundColor: '#4a9040', borderRadius: 8, padding: 10, marginLeft: 8 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  pathText: { color: '#a0c080', fontSize: 12, marginBottom: 16 },
  editRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  input: {
    flex: 1, backgroundColor: '#2a3e2a', color: '#fff',
    borderRadius: 8, padding: 10, fontSize: 12,
  },
  error: { color: '#ff6060', marginBottom: 12 },
  empty: { color: '#666', textAlign: 'center', marginTop: 40 },
  card: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 14, marginBottom: 8 },
  cardName: { color: '#fff', fontSize: 15, fontWeight: '600' },
  cardDate: { color: '#a0c080', fontSize: 12, marginTop: 2 },
})
