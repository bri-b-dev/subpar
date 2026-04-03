import { useEffect, useState } from 'react'
import { View, Text, Pressable, FlatList, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { getSessionsByUser } from '@/modules/drills/repository'
import type { TrainingSession } from '@/types'

export default function TrainingScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [sessions, setSessions] = useState<TrainingSession[]>([])

  useEffect(() => {
    if (user) getSessionsByUser(user.id).then(s => setSessions(s.slice(0, 10)))
  }, [user])

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Training</Text>

      <Pressable style={styles.ctaButton} onPress={() => router.push('/training/library')}>
        <Text style={styles.ctaText}>+ Session starten</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Letzte Sessions</Text>
      {sessions.length === 0 ? (
        <Text style={styles.empty}>Noch keine Sessions. Leg los!</Text>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={s => s.id}
          renderItem={({ item }) => (
            <View style={styles.sessionCard}>
              <Text style={styles.sessionDate}>{item.date}</Text>
              <Text style={styles.sessionType}>
                {item.type === 'free' ? 'Freie Session' : item.drillTemplateId ?? 'Drill'}
              </Text>
              <Text style={styles.sessionFeeling}>{'★'.repeat(item.feeling)}</Text>
            </View>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 20 },
  ctaButton: { backgroundColor: '#4a9040', borderRadius: 12, padding: 18, alignItems: 'center', marginBottom: 24 },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  sectionTitle: { fontSize: 16, color: '#a0c080', fontWeight: '600', marginBottom: 12 },
  empty: { color: '#666', textAlign: 'center', marginTop: 40 },
  sessionCard: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 14, marginBottom: 8 },
  sessionDate: { color: '#a0c080', fontSize: 13 },
  sessionType: { color: '#fff', fontSize: 15, fontWeight: '600', marginTop: 2 },
  sessionFeeling: { color: '#f0c040', marginTop: 4 },
})
