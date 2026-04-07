import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, Pressable, StyleSheet, Platform,
} from 'react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { useVideoStore } from '@/store/video-store'
import {
  checkManageExternalStoragePermission,
  requestManageExternalStoragePermission,
  listVideos,
  VideoFile,
} from '@/modules/video/file-access'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { AppTextInput } from '@/theme/components/text-input'
import { PrimaryButton } from '@/theme/components/primary-button'

const DEFAULT_GARMIN_PATH = '/sdcard/Android/obb/com.garmin.android.apps.golf'

export default function VideoListScreen() {
  const router = useRouter()
  const { folderPath, hasPermission, isLoaded, load, setFolderPath, setHasPermission } = useVideoStore()
  const [videos, setVideos] = useState<VideoFile[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [editPath, setEditPath] = useState('')
  const [error, setError] = useState<string | null>(null)
  const isAndroid = Platform.OS === 'android'

  useEffect(() => {
    load()
  }, [])

  // Re-check permission each time the screen gains focus (user may have just granted it)
  useFocusEffect(useCallback(() => {
    checkManageExternalStoragePermission().then(setHasPermission)
  }, []))

  useEffect(() => {
    if (!isAndroid) {
      setVideos([])
      setError(null)
      return
    }

    if (!isLoaded || !hasPermission) {
      setVideos([])
      return
    }
    const path = folderPath ?? DEFAULT_GARMIN_PATH
    setError(null)
    listVideos(path)
      .then(setVideos)
      .catch(e => setError(`Ordner nicht gefunden: ${(e as Error).message}`))
  }, [hasPermission, folderPath, isLoaded, isAndroid])

  const handleSavePath = async () => {
    await setFolderPath(editPath.trim())
    setIsEditing(false)
    setError(null)
  }

  const handleRequestAccess = async () => {
    const opened = await requestManageExternalStoragePermission()
    if (!opened) {
      setError('Dieser Zugriff ist nur auf Android verfuegbar.')
    }
  }

  if (!isLoaded) return null

  if (!isAndroid) {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Videos</Text>
        <Text style={styles.info}>
          Der direkte Zugriff auf Garmin-Dateien ist nur auf Android verfuegbar. Im Web koennen derzeit keine lokalen Garmin-Dateien geoeffnet werden.
        </Text>
      </View>
    )
  }

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Videos</Text>
        <Text style={styles.info}>
          Zum Zugriff auf Garmin-Videos wird die Berechtigung „Alle Dateien verwalten" benötigt.
        </Text>
        <PrimaryButton label="Zugriff einrichten" onPress={handleRequestAccess} />
      </View>
    )
  }

  const activePath = folderPath ?? DEFAULT_GARMIN_PATH

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Videos</Text>

      {isEditing ? (
        <View style={styles.editRow}>
          <AppTextInput
            style={styles.input}
            value={editPath}
            onChangeText={setEditPath}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <PrimaryButton label="OK" onPress={handleSavePath} containerStyle={styles.smallButton} />
        </View>
      ) : (
        <Pressable onPress={() => { setEditPath(activePath); setIsEditing(true) }}>
          <Text style={styles.pathText}>📁 {activePath}</Text>
        </Pressable>
      )}

      {!!error && <Text style={styles.error}>{error}</Text>}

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
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.md },
  info: { color: colors.textMuted, marginBottom: spacing.lg, lineHeight: 22 },
  smallButton: { marginLeft: spacing.xs, marginTop: 0, paddingVertical: 10, paddingHorizontal: 14 },
  pathText: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.md },
  editRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  input: {
    flex: 1,
    fontSize: 12,
    padding: 10,
  },
  error: { color: '#FF8F8F', marginBottom: spacing.sm },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  cardName: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  cardDate: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
})
