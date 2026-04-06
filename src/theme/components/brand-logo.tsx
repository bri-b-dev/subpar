import { View, Text, StyleSheet } from 'react-native'

import { colors } from '@/theme/colors'
import { spacing, radii } from '@/theme/spacing'
import { typography } from '@/theme/typography'

type BrandLogoProps = {
  compact?: boolean
  subtitle?: string
}

export function BrandLogo({ compact = false, subtitle }: Readonly<BrandLogoProps>) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.icon, compact ? styles.iconCompact : styles.iconDefault]}>
        <View style={styles.fairwayCut} />
        <Text style={styles.iconText}>SP</Text>
      </View>
      <View style={styles.wordmarkRow}>
        <Text style={[styles.wordmark, compact ? styles.wordmarkCompact : styles.wordmarkDefault]}>Sub</Text>
        <Text
          style={[
            styles.wordmark,
            compact ? styles.wordmarkCompact : styles.wordmarkDefault,
            styles.wordmarkPar,
          ]}
        >
          Par
        </Text>
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  icon: {
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  iconDefault: {
    width: 96,
    height: 96,
  },
  iconCompact: {
    width: 80,
    height: 80,
  },
  fairwayCut: {
    position: 'absolute',
    left: -22,
    top: 42,
    width: 140,
    height: 30,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    transform: [{ rotate: '-24deg' }],
    opacity: 0.28,
  },
  iconText: {
    color: colors.textPrimary,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  wordmark: {
    ...typography.display,
    color: colors.textPrimary,
  },
  wordmarkDefault: {
    fontSize: typography.display.fontSize,
  },
  wordmarkCompact: {
    fontSize: 36,
  },
  wordmarkPar: {
    color: colors.parHighlight,
  },
  subtitle: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    ...typography.subtitle,
    textAlign: 'center',
  },
})
