import { useCallback, useState } from 'react'
import { View, Text, Pressable, ScrollView, StyleSheet, Platform } from 'react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { CartesianChart, Line } from 'victory-native'
import { useAuthStore } from '@/store/auth-store'
import { getRoundsByUser, getSnapshotHistory } from '@/modules/handicap/repository'
import type { HcpRound, HcpSnapshot } from '@/types'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'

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
  const canRenderNativeChart = Platform.OS !== 'web' && chartData.length > 1

  // Trend: compare last two snapshots
  const trend = snapshots.length >= 2
    ? snapshots[snapshots.length - 1].handicapIndex - snapshots[snapshots.length - 2].handicapIndex
    : null

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Handicap</Text>

      <View style={styles.hiCard}>
        <Text style={styles.hiLabel}>Aktueller Handicap Index</Text>
        <View style={styles.hiRow}>
          <Text style={styles.hiValue}>{currentHI?.toFixed(1) ?? '—'}</Text>
          {trend !== null && (
            <View style={[styles.trendBadge, trend < 0 ? styles.trendGood : styles.trendBad]}>
              <Text style={styles.trendText}>
                {trend < 0 ? '▼' : '▲'} {Math.abs(trend).toFixed(1)}
              </Text>
            </View>
          )}
        </View>
        <Text style={styles.hiSub}>{rounds.length} {rounds.length === 1 ? 'Runde' : 'Runden'} eingetragen</Text>
      </View>

      {canRenderNativeChart && (
        <View style={styles.chartContainer}>
          <Text style={styles.sectionTitle}>Verlauf</Text>
          <View style={{ height: 200 }}>
            <CartesianChart
              data={chartData}
              xKey="x"
              yKeys={['y']}
            >
              {({ points }) => (
                <Line
                  points={points.y}
                  color={colors.accent}
                  strokeWidth={2}
                  curveType="linear"
                />
              )}
            </CartesianChart>
          </View>
        </View>
      )}

      {Platform.OS === 'web' && chartData.length > 1 && (
        <View style={styles.chartFallback}>
          <Text style={styles.sectionTitle}>Verlauf</Text>
          <Text style={styles.chartFallbackText}>
            Chart-Ansicht ist im Web-Build derzeit deaktiviert.
          </Text>
        </View>
      )}

      <Pressable
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
        onPress={() => router.push('/stats/add-round')}
      >
        <Text style={styles.addText}>+ Runde eintragen</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Letzte Runden</Text>
      {rounds.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🏌️</Text>
          <Text style={styles.emptyText}>Noch keine Runden eingetragen.</Text>
        </View>
      ) : (
        rounds.slice(0, 5).map(round => (
          <View key={round.id} style={styles.roundCard}>
            <View style={styles.roundMain}>
              <Text style={styles.roundCourse}>{round.courseName}</Text>
              <Text style={styles.roundDate}>{round.date}</Text>
            </View>
            <View style={styles.roundDiffContainer}>
              <Text style={styles.roundDiff}>{round.scoreDifferential.toFixed(1)}</Text>
              <Text style={styles.roundDiffLabel}>SD</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.lg },
  hiCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  hiLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: spacing.xs },
  hiRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  hiValue: { fontSize: 56, fontWeight: '900', color: colors.textPrimary, lineHeight: 64 },
  trendBadge: { borderRadius: radii.sm, paddingHorizontal: 8, paddingVertical: 4 },
  trendGood: { backgroundColor: 'rgba(15,163,177,0.15)' },
  trendBad: { backgroundColor: 'rgba(240,138,138,0.15)' },
  trendText: { fontSize: 13, fontWeight: '700', color: colors.accent },
  hiSub: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  chartContainer: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  chartFallback: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  chartFallbackText: { color: colors.textMuted, fontSize: 13, marginTop: spacing.xs },
  sectionTitle: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  addButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  addButtonPressed: { backgroundColor: colors.accentPressed },
  addText: { color: colors.accentText, ...typography.button },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyIcon: { fontSize: 32, marginBottom: spacing.sm },
  emptyText: { color: colors.textMuted, fontSize: 15 },
  roundCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roundMain: { flex: 1, marginRight: spacing.sm },
  roundCourse: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  roundDate: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  roundDiffContainer: { alignItems: 'flex-end' },
  roundDiff: { color: colors.parHighlight, fontSize: 18, fontWeight: '800' },
  roundDiffLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '600', letterSpacing: 0.5 },
})
