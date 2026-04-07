import { useState } from 'react'
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { createSnapshot } from '@/modules/handicap/repository'
import * as Crypto from 'expo-crypto'
import { colors } from '@/theme/colors'
import { spacing, radii } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { BrandLogo } from '@/theme/components/brand-logo'
import { AppTextInput } from '@/theme/components/text-input'
import { PrimaryButton } from '@/theme/components/primary-button'

export default function OnboardingScreen() {
  const [name] = useState('')
  const [handicap, setHandicap] = useState('')
  const { user } = useAuthStore()
  const router = useRouter()

  async function handleContinue() {
    if (!user) return
    const hi = Number.parseFloat(handicap.replace(',', '.'))
    if (Number.isNaN(hi) || hi < 0 || hi > 54) return

    await createSnapshot({
      id: Crypto.randomUUID(),
      userId: user.id,
      date: new Date().toISOString().split('T')[0],
      handicapIndex: hi,
    })

    router.replace('/(tabs)/training')
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.inner}>
          <View style={styles.bgOrbTop} />
          <View style={styles.bgOrbBottom} />
          <View style={styles.header}>
            <BrandLogo compact />
            <Text style={styles.title}>Willkommen{name ? `, ${name}` : ''}!</Text>
            <Text style={styles.subtitle}>Wie lautet dein aktuelles Handicap?</Text>
          </View>

          <View style={styles.form}>
            <AppTextInput
              style={styles.input}
              placeholder="z.B. 18.4"
              value={handicap}
              onChangeText={setHandicap}
              keyboardType="decimal-pad"
            />
            <PrimaryButton label="Loslegen" onPress={handleContinue} />
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  bgOrbTop: {
    position: 'absolute',
    top: -110,
    left: -90,
    width: 260,
    height: 260,
    borderRadius: 999,
    backgroundColor: '#0C5F68',
    opacity: 0.23,
  },
  bgOrbBottom: {
    position: 'absolute',
    bottom: -130,
    right: -100,
    width: 280,
    height: 280,
    borderRadius: 999,
    backgroundColor: colors.parHighlight,
    opacity: 0.12,
  },
  header: { alignItems: 'center', marginBottom: spacing.xxl },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 26,
  },
  form: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    fontSize: 24,
    textAlign: 'center',
    fontWeight: '600',
  },
})
