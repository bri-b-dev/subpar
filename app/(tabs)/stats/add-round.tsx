import { useState } from 'react'
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import * as Crypto from 'expo-crypto'
import * as DocumentPicker from 'expo-document-picker'
import { createRound, createSnapshot, getRoundsByUser } from '@/modules/handicap/repository'
import { computeScoreDifferential, computeHandicapIndex } from '@/modules/handicap/calculator'
import { parsePdf, isWebPlatform } from '@/modules/handicap/pdf-import'
import { useAuthStore } from '@/store/auth-store'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { AppTextInput } from '@/theme/components/text-input'
import { PrimaryButton } from '@/theme/components/primary-button'

export default function AddRoundScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [courseName, setCourseName] = useState('')
  const [courseRating, setCourseRating] = useState('')
  const [slope, setSlope] = useState('')
  const [grossScore, setGrossScore] = useState('')

  async function handleSave() {
    if (!user) return
    const cr = Number.parseFloat(courseRating.replace(',', '.'))
    const sl = Number.parseInt(slope, 10)
    const gs = Number.parseInt(grossScore, 10)
    if (!courseName || Number.isNaN(cr) || Number.isNaN(sl) || Number.isNaN(gs)) {
      Alert.alert('Bitte alle Felder ausfüllen')
      return
    }
    try {
      const sd = computeScoreDifferential(gs, cr, sl)
      const roundId = Crypto.randomUUID()
      await createRound({
        id: roundId,
        userId: user.id,
        date, courseName,
        courseRating: cr, slope: sl,
        scoreDifferential: sd,
        grossScore: gs,
        source: 'manual',
      })
      await updateHandicapSnapshot(user.id)
      Alert.alert('Gespeichert!', `Score Differential: ${sd.toFixed(1)}`, [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch (e) {
      console.error(e)
      Alert.alert('Fehler', 'Runde konnte nicht gespeichert werden.')
    }
  }

  async function handlePdfImport() {
    if (!user) return
    if (!isWebPlatform()) {
      Alert.alert('PDF-Import', 'PDF-Import ist im Browser verfügbar. Öffne die Web-Version auf subpar.app.')
      return
    }
    // Web-only: use file input via document picker
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' })
    if (result.canceled || !result.assets?.[0]) return

    const asset = result.assets[0]

    try {
      const response = await fetch(asset.uri)
      const blob = await response.blob()
      const file = new File([blob], asset.name, { type: 'application/pdf' })
      const rounds = await parsePdf(file)
      for (const r of rounds) {
        await createRound({
          id: Crypto.randomUUID(),
          userId: user.id,
          date: r.date,
          courseName: r.courseName || 'Importiert',
          courseRating: r.courseRating,
          slope: r.slope,
          scoreDifferential: r.scoreDifferential,
          source: 'pdf_import',
        })
      }
      await updateHandicapSnapshot(user.id)
      Alert.alert('Importiert!', `${rounds.length} Runden importiert.`, [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch (e) {
      console.error(e)
      Alert.alert('Fehler beim Import', 'Bitte "Scoring Record (Detailliert)" PDF verwenden.')
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Runde eintragen</Text>
      <Text style={styles.subtitle}>Fuege eine neue Runde hinzu oder importiere dein DGV Scoring Record (PDF).</Text>

      {[
        { label: 'Datum', value: date, onChangeText: setDate, placeholder: 'YYYY-MM-DD' },
        { label: 'Platzname', value: courseName, onChangeText: setCourseName, placeholder: 'z.B. GC Musterstadt' },
        { label: 'Course Rating', value: courseRating, onChangeText: setCourseRating, placeholder: 'z.B. 72.4', keyboardType: 'decimal-pad' as const },
        { label: 'Slope', value: slope, onChangeText: setSlope, placeholder: 'z.B. 125', keyboardType: 'number-pad' as const },
        { label: 'Brutto Score', value: grossScore, onChangeText: setGrossScore, placeholder: 'z.B. 92', keyboardType: 'number-pad' as const },
      ].map(field => (
        <View key={field.label}>
          <Text style={styles.label}>{field.label}</Text>
          <AppTextInput
            style={styles.input}
            value={field.value}
            onChangeText={field.onChangeText}
            placeholder={field.placeholder}
            keyboardType={field.keyboardType ?? 'default'}
          />
        </View>
      ))}

      <PrimaryButton label="Runde speichern" onPress={handleSave} containerStyle={styles.saveButton} />

      <Pressable style={styles.pdfButton} onPress={handlePdfImport}>
        <Text style={styles.pdfText}>DGV Scoring Record importieren (PDF)</Text>
      </Pressable>
    </ScrollView>
  )
}

async function updateHandicapSnapshot(userId: string) {
  const rounds = await getRoundsByUser(userId)
  const hi = computeHandicapIndex(rounds)
  await createSnapshot({
    id: Crypto.randomUUID(),
    userId,
    date: new Date().toISOString().split('T')[0],
    handicapIndex: hi,
  })
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  heading: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontSize: 14,
    marginBottom: 6,
    marginTop: spacing.sm,
    fontWeight: '600',
  },
  input: {
    fontSize: 16,
  },
  saveButton: {
    marginTop: spacing.lg,
  },
  pdfButton: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  pdfText: {
    color: colors.parHighlight,
    ...typography.button,
    textAlign: 'center',
  },
})
