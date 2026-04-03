import { useCallback, useState } from 'react'
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { CartesianChart, Line } from 'victory-native'
import { useAuthStore } from '@/store/auth-store'
import { getRoundsByUser, getSnapshotHistory } from '@/modules/handicap/repository'
import type { HcpRound, HcpSnapshot } from '@/types'

export default function StatsScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [rounds, setRounds] = useState<HcpRound[]>([])
  const [snapshots, setSnapshots] = useState<HcpSnapshot[]>([])
  const [currentHI, setCurrentHI] = useState<number | null>(null)

  useFocusEffect(useCallback(() => {
    if (!user) return
    getRoundsByUser(user.id).then(setRounds).catch(console.error)
    getSnapshotHistory(user.id).then(snaps => {
      setSnapshots(snaps)
      if (snaps.length > 0) setCurrentHI(snaps[snaps.length - 1].handicapIndex)
    }).catch(console.error)
  }, [user]))

  const chartData = snapshots.map((s, i) => ({ x: i + 1, y: s.handicapIndex }))

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Stats</Text>

      <View style={styles.hiCard}>
        <Text style={styles.hiLabel}>Aktuelles Handicap</Text>
        <Text style={styles.hiValue}>{currentHI?.toFixed(1) ?? '—'}</Text>
        <Text style={styles.hiSub}>{rounds.length} Runden eingetragen</Text>
      </View>

      {chartData.length > 1 && (
        <View style={styles.chartContainer}>
          <Text style={styles.sectionTitle}>Handicap-Verlauf</Text>
          <View style={{ height: 200 }}>
            <CartesianChart
              data={chartData}
              xKey="x"
              yKeys={['y']}
            >
              {({ points }) => (
                <Line
                  points={points.y}
                  color="#4a9040"
                  strokeWidth={2}
                  curveType="linear"
                />
              )}
            </CartesianChart>
          </View>
        </View>
      )}

      <Pressable style={styles.addButton} onPress={() => router.push('/stats/add-round')}>
        <Text style={styles.addText}>+ Runde eintragen</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Letzte Runden</Text>
      {rounds.slice(0, 5).map(round => (
        <View key={round.id} style={styles.roundCard}>
          <Text style={styles.roundDate}>{round.date}</Text>
          <Text style={styles.roundCourse}>{round.courseName}</Text>
          <Text style={styles.roundDiff}>SD: {round.scoreDifferential.toFixed(1)}</Text>
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 20 },
  hiCard: { backgroundColor: '#4a9040', borderRadius: 16, padding: 24, marginBottom: 20, alignItems: 'center' },
  hiLabel: { color: '#c0e0a0', fontSize: 14 },
  hiValue: { fontSize: 56, fontWeight: '900', color: '#fff' },
  hiSub: { color: '#c0e0a0', fontSize: 13, marginTop: 4 },
  chartContainer: { backgroundColor: '#2a3e2a', borderRadius: 12, padding: 8, marginBottom: 16 },
  sectionTitle: { color: '#a0c080', fontSize: 15, fontWeight: '700', marginBottom: 10, marginTop: 8 },
  addButton: { backgroundColor: '#2a3e2a', borderRadius: 10, padding: 16, alignItems: 'center', marginBottom: 16 },
  addText: { color: '#4a9040', fontSize: 16, fontWeight: '700' },
  roundCard: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roundDate: { color: '#a0c080', fontSize: 12 },
  roundCourse: { color: '#fff', fontSize: 14, flex: 1, marginHorizontal: 8 },
  roundDiff: { color: '#f0c040', fontSize: 14, fontWeight: '600' },
})
