import { useState } from 'react'
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { getDrills, getDrillsByCategory, searchDrills } from '@/modules/drills/library'
import type { DrillCategory, DrillTemplate } from '@/types'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { AppTextInput } from '@/theme/components/text-input'

const CATEGORIES: DrillCategory[] = ['Putting', 'Chipping', 'Pitching', 'Bunker', 'Driving Range', 'Technik']

export default function LibraryScreen() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<DrillCategory | null>(null)

  let drills: DrillTemplate[]
  if (query) {
    drills = searchDrills(query)
  } else if (activeCategory) {
    drills = getDrillsByCategory(activeCategory)
  } else {
    drills = getDrills()
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Drill-Bibliothek</Text>
      <Text style={styles.subtitle}>Finde gezielte Drills fuer Range, Platz und Technik.</Text>

      <AppTextInput
        style={styles.search}
        placeholder="Drill suchen..."
        value={query}
        onChangeText={text => { setQuery(text); if (text) setActiveCategory(null) }}
      />

      <View style={styles.categories}>
        {CATEGORIES.map(cat => (
          <Pressable
            key={cat}
            style={[styles.chip, activeCategory === cat && styles.chipActive]}
            onPress={() => setActiveCategory(activeCategory === cat ? null : cat)}
          >
            <Text style={[styles.chipText, activeCategory === cat && styles.chipTextActive]}>
              {cat}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={drills}
        keyExtractor={d => d.id}
        renderItem={({ item }) => <DrillCard drill={item} onPress={() => router.push(`/training/drill/${item.id}`)} />}
      />
    </View>
  )
}

function DrillCard({ drill, onPress }: Readonly<{ drill: DrillTemplate; onPress: () => void }>) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{drill.title}</Text>
        <Text style={styles.cardCategory}>{drill.category}</Text>
      </View>
      <Text style={styles.cardSummary}>{drill.summary}</Text>
      <Text style={styles.cardMeta}>{drill.duration.hardStop} min · {'◆'.repeat(drill.difficulty.base)}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.xs },
  subtitle: { ...typography.subtitle, color: colors.textMuted, marginBottom: spacing.sm },
  search: { marginBottom: spacing.sm },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.accentText },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cardTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', flex: 1 },
  cardCategory: { color: colors.textMuted, fontSize: 12 },
  cardSummary: { color: colors.textMuted, fontSize: 13, marginBottom: 6 },
  cardMeta: { color: colors.parHighlight, fontSize: 12, fontWeight: '600' },
})
