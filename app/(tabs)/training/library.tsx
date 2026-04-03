import { useState } from 'react'
import { View, Text, TextInput, FlatList, Pressable, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { getDrills, getDrillsByCategory, searchDrills } from '@/modules/drills/library'
import type { DrillCategory, DrillTemplate } from '@/types'

const CATEGORIES: DrillCategory[] = ['Putting', 'Chipping', 'Pitching', 'Bunker', 'Driving Range', 'Technik']

export default function LibraryScreen() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<DrillCategory | null>(null)

  const drills = query
    ? searchDrills(query)
    : activeCategory
    ? getDrillsByCategory(activeCategory)
    : getDrills()

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Drill-Bibliothek</Text>

      <TextInput
        style={styles.search}
        placeholder="Drill suchen..."
        placeholderTextColor="#666"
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

function DrillCard({ drill, onPress }: { drill: DrillTemplate; onPress: () => void }) {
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
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 12 },
  search: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 12, color: '#fff', marginBottom: 12 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { backgroundColor: '#2a3e2a', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: '#4a9040' },
  chipText: { color: '#a0c080', fontSize: 13 },
  chipTextActive: { color: '#fff' },
  card: { backgroundColor: '#2a3e2a', borderRadius: 10, padding: 14, marginBottom: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cardTitle: { color: '#fff', fontSize: 15, fontWeight: '700', flex: 1 },
  cardCategory: { color: '#a0c080', fontSize: 12 },
  cardSummary: { color: '#ccc', fontSize: 13, marginBottom: 6 },
  cardMeta: { color: '#888', fontSize: 12 },
})
