import { TextInput, StyleSheet, type TextInputProps } from 'react-native'

import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'

type AppTextInputProps = TextInputProps

export function AppTextInput(props: Readonly<AppTextInputProps>) {
  return <TextInput placeholderTextColor={colors.textMuted} {...props} style={[styles.input, props.style]} />
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: colors.inputBackground,
    color: colors.textPrimary,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...typography.body,
  },
})
