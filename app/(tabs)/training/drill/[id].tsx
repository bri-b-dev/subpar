import { useState, useEffect, useRef, useCallback } from 'react'
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, AppState, AppStateStatus } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as Crypto from 'expo-crypto'
import { getDrillById } from '@/modules/drills/library'
import { resolveHcpTarget, formatTarget } from '@/modules/drills/hcp-targets'
import { createSession } from '@/modules/drills/repository'
import { getLatestSnapshot } from '@/modules/handicap/repository'
import { useAuthStore } from '@/store/auth-store'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { AppTextInput } from '@/theme/components/text-input'
import { PrimaryButton } from '@/theme/components/primary-button'

type TimerState = 'idle' | 'running' | 'paused' | 'done'

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function DrillTimer({ totalSeconds }: { totalSeconds: number }) {
  const [remaining, setRemaining] = useState(totalSeconds)
  const [state, setState] = useState<TimerState>('idle')
  // Wall-clock: when will the timer end? null when not running.
  const endAtRef = useRef<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const appStateRef = useRef<AppStateStatus>(AppState.currentState)

  const clearTicking = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  // Compute remaining from wall clock and handle completion.
  const tick = useCallback(() => {
    if (endAtRef.current === null) return
    const secs = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000))
    setRemaining(secs)
    if (secs <= 0) {
      clearTicking()
      endAtRef.current = null
      setState('done')
    }
  }, [clearTicking])

  const startTicking = useCallback(() => {
    clearTicking()
    tick() // immediate update avoids 1-second blank
    intervalRef.current = setInterval(tick, 500) // poll at 500 ms for responsiveness
  }, [clearTicking, tick])

  // Start or resume: anchor endAt to now.
  const handleStart = useCallback(() => {
    setRemaining(prev => {
      endAtRef.current = Date.now() + prev * 1000
      return prev
    })
    setState('running')
    startTicking()
  }, [startTicking])

  const handlePause = useCallback(() => {
    clearTicking()
    endAtRef.current = null
    setState('paused')
  }, [clearTicking])

  const handleReset = useCallback(() => {
    clearTicking()
    endAtRef.current = null
    setRemaining(totalSeconds)
    setState('idle')
  }, [clearTicking, totalSeconds])

  // AppState: restart interval when app returns to foreground while running.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      const prev = appStateRef.current
      appStateRef.current = next
      if (prev !== 'active' && next === 'active' && endAtRef.current !== null) {
        // Back to foreground — restart polling; wall-clock gives correct remaining
        startTicking()
      } else if (next !== 'active' && endAtRef.current !== null) {
        // Going to background — stop polling (endAt stays intact)
        clearTicking()
      }
    })
    return () => {
      sub.remove()
      clearTicking()
    }
  }, [startTicking, clearTicking])

  const progress = 1 - remaining / totalSeconds
  const isDone = state === 'done'

  return (
    <View style={timerStyles.container}>
      <View style={timerStyles.trackWrap}>
        <View style={timerStyles.track}>
          <View
            style={[
              timerStyles.fill,
              { width: `${Math.round(progress * 100)}%` as any },
              isDone && timerStyles.fillDone,
            ]}
          />
        </View>
      </View>

      <View style={timerStyles.body}>
        <Text style={[timerStyles.time, isDone && timerStyles.timeDone]}>
          {isDone ? '✓' : formatTime(remaining)}
        </Text>
        <Text style={timerStyles.label}>
          {isDone ? 'Fertig!' : state === 'idle' ? 'Timer starten' : state === 'paused' ? 'Pausiert' : 'läuft…'}
        </Text>
      </View>

      <View style={timerStyles.controls}>
        {state === 'running' ? (
          <Pressable style={timerStyles.btnSecondary} onPress={handlePause}>
            <Text style={timerStyles.btnSecondaryText}>⏸ Pause</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[timerStyles.btnPrimary, isDone && timerStyles.btnDisabled]}
            onPress={handleStart}
            disabled={isDone}
          >
            <Text style={timerStyles.btnPrimaryText}>
              {state === 'idle' ? '▶ Start' : '▶ Weiter'}
            </Text>
          </Pressable>
        )}
        {state !== 'idle' && (
          <Pressable style={timerStyles.btnReset} onPress={handleReset}>
            <Text style={timerStyles.btnResetText}>↺</Text>
          </Pressable>
        )}
      </View>
    </View>
  )
}

export default function DrillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuthStore()
  const router = useRouter()
  const drillData = getDrillById(id)

  const [currentHI, setCurrentHI] = useState<number | null>(null)
  const [resultValue, setResultValue] = useState('')
  const [feeling, setFeeling] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (user) {
      getLatestSnapshot(user.id).then(s => setCurrentHI(s?.handicapIndex ?? null))
    }
  }, [user])

  if (!drillData) return <View style={styles.container}><Text style={styles.error}>Drill nicht gefunden</Text></View>

  const drill = drillData
  const durationMin = drill.duration.hardStop

  const target = currentHI === null ? null : resolveHcpTarget(drill.hcpTargets, currentHI)

  async function handleLogSession() {
    if (!user) return
    const numericValue = Number.parseFloat(resultValue)
    const parsedValue = drill.metric.type === 'qualitative' || Number.isNaN(numericValue)
      ? resultValue || undefined
      : numericValue

    try {
      await createSession({
        id: Crypto.randomUUID(),
        userId: user.id,
        date: new Date().toISOString().split('T')[0],
        durationMin,
        type: 'drill',
        drillTemplateId: drill.id,
        resultValue: parsedValue,
        hcpAtSession: currentHI ?? undefined,
        feeling,
        notes: notes || undefined,
      })
      Alert.alert('Gespeichert!', 'Session wurde eingetragen.', [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch {
      Alert.alert('Fehler', 'Session konnte nicht gespeichert werden.')
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{drill.title}</Text>
      <Text style={styles.category}>{drill.category} · {drill.duration.hardStop} min</Text>
      <Text style={styles.summary}>{drill.summary}</Text>

      {target != null && (
        <View style={styles.targetBox}>
          <Text style={styles.targetLabel}>Dein Ziel (HCP {currentHI?.toFixed(1)})</Text>
          <Text style={styles.targetValue}>{formatTarget(target, drill.metric.unit)}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Aufbau</Text>
      <Text style={styles.body}>{drill.instructions.training}</Text>

      <Text style={styles.sectionTitle}>Test</Text>
      <Text style={styles.body}>{drill.instructions.test}</Text>

      <DrillTimer totalSeconds={durationMin * 60} />

      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Session loggen</Text>

      <Text style={styles.label}>Ergebnis ({drill.metric.unit})</Text>
      <AppTextInput
        style={styles.input}
        value={resultValue}
        onChangeText={setResultValue}
        keyboardType={drill.metric.type === 'qualitative' ? 'default' : 'decimal-pad'}
        placeholder={`z.B. ${target === null ? '—' : formatTarget(target, '')}`}
      />

      <Text style={styles.label}>Gefühl</Text>
      <View style={styles.stars}>
        {([1, 2, 3, 4, 5] as const).map(n => (
          <Pressable key={n} onPress={() => setFeeling(n)}>
            <Text style={[styles.star, n <= feeling && styles.starActive]}>★</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Notizen</Text>
      <AppTextInput
        style={[styles.input, styles.textArea]}
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="Optional..."
      />

      <PrimaryButton label="Session speichern" onPress={handleLogSession} containerStyle={styles.saveButton} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  error: { color: '#F08A8A', fontSize: 16 },
  title: { ...typography.title, color: colors.textPrimary, marginBottom: 4 },
  category: { color: colors.textMuted, fontSize: 14, marginBottom: spacing.sm },
  summary: { color: colors.textMuted, fontSize: 15, marginBottom: spacing.md, lineHeight: 22 },
  targetBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  targetLabel: { color: colors.textMuted, fontSize: 13 },
  targetValue: { color: colors.parHighlight, fontSize: 24, fontWeight: '800', marginTop: 4 },
  sectionTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginTop: spacing.sm, marginBottom: spacing.xs },
  body: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
  label: { color: colors.textMuted, fontSize: 14, marginBottom: 6, marginTop: spacing.sm, fontWeight: '600' },
  input: { fontSize: 16 },
  textArea: { height: 80, textAlignVertical: 'top' },
  stars: { flexDirection: 'row', gap: spacing.xs },
  star: { fontSize: 32, color: colors.border },
  starActive: { color: colors.parHighlight },
  saveButton: { marginTop: spacing.lg, marginBottom: spacing.xl },
})

const timerStyles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.lg,
    overflow: 'hidden',
  },
  trackWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  track: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  fillDone: {
    backgroundColor: colors.parHighlight,
  },
  body: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  time: {
    fontSize: 52,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  timeDone: {
    color: colors.parHighlight,
    fontSize: 48,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 4,
    letterSpacing: 0.5,
  },
  controls: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.md,
    paddingTop: 0,
  },
  btnPrimary: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.sm,
    alignItems: 'center',
  },
  btnDisabled: {
    backgroundColor: colors.border,
  },
  btnPrimaryText: {
    color: colors.accentText,
    fontSize: 16,
    fontWeight: '700',
  },
  btnSecondary: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  btnReset: {
    width: 44,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnResetText: {
    color: colors.textMuted,
    fontSize: 20,
  },
})
