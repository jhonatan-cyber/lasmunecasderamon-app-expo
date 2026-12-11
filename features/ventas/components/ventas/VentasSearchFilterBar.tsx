import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SearchBar } from '@/components/ui/SearchBar';
import { FontFamily } from '@/constants/fonts';
import { useAccentColor } from '@/hooks/useAccentColor';

interface VentasSearchFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  placeholder?: string;
}

export function VentasSearchFilterBar({
  searchQuery,
  onSearchChange,
  activeFilterCount,
  onOpenFilters,
  placeholder = 'Buscar código o cliente...',
}: VentasSearchFilterBarProps) {
  const { accentColor, accentText, cardBg, textPrimary, borderColor } =
    useAccentColor();

  return (
    <View style={styles.searchRow}>
      <View style={styles.searchField}>
        <SearchBar
          compact
          placeholder={placeholder}
          value={searchQuery}
          onChangeText={onSearchChange}
          onClear={() => onSearchChange('')}
        />
      </View>
      <Pressable
        onPress={onOpenFilters}
        accessibilityRole="button"
        accessibilityLabel={`Filtrar ventas${activeFilterCount ? `, ${activeFilterCount} filtros activos` : ''}`}
        style={[
          styles.filterBtn,
          {
            backgroundColor: activeFilterCount ? `${accentColor}18` : cardBg,
            borderColor: activeFilterCount ? accentColor : borderColor,
          },
        ]}
      >
        <Ionicons
          name="options-outline"
          size={18}
          color={activeFilterCount ? accentColor : textPrimary}
        />
        {activeFilterCount > 0 && (
          <View style={[styles.filterBadge, { backgroundColor: accentColor }]}>
            <Text style={[styles.filterBadgeText, { color: accentText }]}>
              {activeFilterCount}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchField: { flex: 1 },
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: { fontSize: 10, fontFamily: FontFamily.black },
});
