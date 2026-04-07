import { useState } from 'react'
import { View, Text, Pressable, StyleSheet, Alert, KeyboardAvoidingView, Platform, Keyboard, TouchableWithoutFeedback } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { colors } from '@/theme/colors'
import { spacing, radii } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { BrandLogo } from '@/theme/components/brand-logo'
import { AppTextInput } from '@/theme/components/text-input'
import { PrimaryButton } from '@/theme/components/primary-button'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const { signIn, signUp } = useAuthStore()
  const router = useRouter()

  async function handleSubmit() {
    if (!email || !password) return
    let error: string | null
    if (isSignUp) {
      error = await signUp(email, password, email.split('@')[0])
      if (!error) router.replace('/auth/onboarding')
    } else {
      error = await signIn(email, password)
    }
    if (error) Alert.alert('Fehler', error)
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
            <BrandLogo subtitle="Drills, Range, Platz, Handicap, Equipment" />
            <Text style={styles.subtitle}>Alles mit Fortschritts-Tracking.</Text>
          </View>
          
          <View style={styles.form}>
            <AppTextInput
              placeholder="E-Mail"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <AppTextInput
              placeholder="Passwort"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <PrimaryButton label={isSignUp ? 'Registrieren' : 'Anmelden'} onPress={handleSubmit} />
            <Pressable onPress={() => setIsSignUp(!isSignUp)}>
              <Text style={styles.link}>
                {isSignUp ? 'Bereits ein Konto? Anmelden' : 'Neu hier? Registrieren'}
              </Text>
            </Pressable>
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
    top: -120,
    right: -100,
    width: 280,
    height: 280,
    borderRadius: 999,
    backgroundColor: '#0C5F68',
    opacity: 0.24,
  },
  bgOrbBottom: {
    position: 'absolute',
    bottom: -140,
    left: -120,
    width: 300,
    height: 300,
    borderRadius: 999,
    backgroundColor: colors.parHighlight,
    opacity: 0.1,
  },
  header: { alignItems: 'center', marginBottom: spacing.xxl },
  subtitle: {
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
    ...typography.subtitle,
  },
  form: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  link: {
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
    ...typography.body,
    fontWeight: '600',
  },
})
