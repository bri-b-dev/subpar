import { useState } from 'react'
import { View, Text, FlatList, Pressable, ScrollView, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { getDrills, getDrillsByCategory, searchDrills } from '@/modules/drills/library'
import type { DrillCategory, DrillTemplate } from '@/types'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { AppTextInput } from '@/theme/components/text-input'

const CATEGORIES: DrillCategory[] = ['Putting', 'Chipping', 'Pitching', 'Bunker', 'Driving Range', 'Technik']

const DIFFICULTY_DOTS = ['◆', '◆◆', '◆◆◆', '◆◆◆◆', '◆◆◆◆◆'] as const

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

      <AppTextInput
        style={styles.search}
        placeholder="Drill suchen..."
        value={query}
        onChangeText={text => { setQuery(text); if (text) setActiveCategory(null) }}
      />

      {/* Horizontal scrollable category chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categories}
        style={styles.categoriesScroll}
      >
        <Pressable
          style={[styles.chip, activeCategory === null && !query && styles.chipActive]}
          onPress={() => { setActiveCategory(null); setQuery('') }}
        >
          <Text style={[styles.chipText, activeCategory === null && !query && styles.chipTextActive]}>
            Alle
          </Text>
        </Pressable>
        {CATEGORIES.map(cat => (
          <Pressable
            key={cat}
            style={[styles.chip, activeCategory === cat && styles.chipActive]}
            onPress={() => { setActiveCategory(activeCategory === cat ? null : cat); setQuery('') }}
          >
            <Text style={[styles.chipText, activeCategory === cat && styles.chipTextActive]}>
              {cat}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={drills}
        keyExtractor={d => d.id}
        renderItem={({ item }) => (
          <DrillCard drill={item} onPress={() => router.push(`/training/drill/${item.id}`)} />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>Keine Drills gefunden.</Text>
        }
      />
    </View>
  )
}

function DrillCard({ drill, onPress }: Readonly<{ drill: DrillTemplate; onPress: () => void }>) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle} numberOfLines={1}>{drill.title}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{drill.category}</Text>
        </View>
      </View>
      <Text style={styles.cardSummary} numberOfLines={2}>{drill.summary}</Text>
      <View style={styles.cardFooter}>
        <Text style={styles.cardDuration}>{drill.duration.hardStop} min</Text>
        <Text style={styles.cardDifficulty}>
          {DIFFICULTY_DOTS[Math.min(drill.difficulty.base - 1, 4)]}
        </Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.md },
  search: { marginBottom: spacing.sm },
  categoriesScroll: { marginBottom: spacing.md },
  categories: { flexDirection: 'row', gap: spacing.xs, paddingRight: spacing.md },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.accentText },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  cardPressed: { opacity: 0.7 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6, gap: spacing.sm },
  cardTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', flex: 1 },
  badge: {
    backgroundColor: colors.background,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  cardSummary: { color: colors.textMuted, fontSize: 13, lineHeight: 18, marginBottom: 8 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardDuration: { color: colors.textMuted, fontSize: 12 },
  cardDifficulty: { color: colors.parHighlight, fontSize: 12, letterSpacing: 1 },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl, fontSize: 15 },
})
