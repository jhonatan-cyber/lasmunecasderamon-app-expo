import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SearchBar } from '@/components/ui/SearchBar';
import { FilterSheet, type FilterGroup } from '@/components/ui/FilterSheet';
import { FontFamily } from '@/constants/fonts';
import { useAccentColor } from '@/hooks/useAccentColor';
import type {
    OvertimeSortField,
    OvertimeSortOrder,
} from '@/features/horas-extras/types/overtimeTable';

const SORT_OPTIONS: { value: OvertimeSortField; label: string }[] = [
    { value: 'fecha_crea', label: 'Creación' },
    { value: 'fecha_mod', label: 'Pago' },
    { value: 'total', label: 'Monto' },
    { value: 'hora', label: 'Horas' },
];

const ORDER_OPTIONS: { value: OvertimeSortOrder; label: string }[] = [
    { value: 'desc', label: 'Descendente' },
    { value: 'asc', label: 'Ascendente' },
];

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

const DEFAULT_SORT: OvertimeSortField = 'fecha_crea';
const DEFAULT_ORDER: OvertimeSortOrder = 'desc';
const DEFAULT_PAGE_SIZE = 10;

interface OvertimeFiltersProps {
    searchTerm: string;
    setSearchTerm: (value: string) => void;
    sortBy: OvertimeSortField;
    setSortBy: (value: OvertimeSortField) => void;
    sortOrder: OvertimeSortOrder;
    setSortOrder: (value: OvertimeSortOrder) => void;
    pageSize: number;
    setPageSize: (value: number) => void;
    onClear: () => void;
}

export function OvertimeFilters({
    searchTerm,
    setSearchTerm,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    pageSize,
    setPageSize,
    onClear,
}: OvertimeFiltersProps) {
    const { accentColor, accentText, cardBg, borderColor, textPrimary } = useAccentColor();
    const [open, setOpen] = useState(false);

    const activeCount =
        (sortBy !== DEFAULT_SORT ? 1 : 0) +
        (sortOrder !== DEFAULT_ORDER ? 1 : 0) +
        (pageSize !== DEFAULT_PAGE_SIZE ? 1 : 0);

    const groups: FilterGroup<any>[] = useMemo(
        () => [
            {
                key: 'sortBy',
                label: 'Ordenar por',
                options: SORT_OPTIONS,
                selected: sortBy,
                onSelect: (value: OvertimeSortField) => setSortBy(value),
            },
            {
                key: 'sortOrder',
                label: 'Orden',
                options: ORDER_OPTIONS,
                selected: sortOrder,
                onSelect: (value: OvertimeSortOrder) => setSortOrder(value),
            },
            {
                key: 'pageSize',
                label: 'Registros por página',
                options: PAGE_SIZE_OPTIONS.map((size) => ({
                    value: String(size),
                    label: String(size),
                })),
                selected: String(pageSize),
                onSelect: (value: string) => setPageSize(Number(value)),
            },
        ],
        [sortBy, sortOrder, pageSize, setSortBy, setSortOrder, setPageSize],
    );

    const handleClear = () => {
        onClear();
        setOpen(false);
    };

    return (
        <>
            <View style={styles.searchRow}>
                <View style={styles.searchField}>
                    <SearchBar
                        compact
                        placeholder="Buscar usuario…"
                        value={searchTerm}
                        onChangeText={setSearchTerm}
                        onClear={() => setSearchTerm('')}
                    />
                </View>
                <Pressable
                    onPress={() => setOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtros${activeCount ? `, ${activeCount} activos` : ''}`}
                    style={[
                        styles.filterBtn,
                        {
                            backgroundColor: activeCount ? `${accentColor}18` : cardBg,
                            borderColor: activeCount ? accentColor : borderColor,
                        },
                    ]}
                >
                    <Ionicons
                        name="options-outline"
                        size={18}
                        color={activeCount ? accentColor : textPrimary}
                    />
                    {activeCount > 0 && (
                        <View style={[styles.filterBadge, { backgroundColor: accentColor }]}>
                            <Text style={[styles.filterBadgeText, { color: accentText }]}>{activeCount}</Text>
                        </View>
                    )}
                </Pressable>
            </View>

            <FilterSheet
                visible={open}
                onClose={() => setOpen(false)}
                title="Filtros"
                subtitle="Orden y paginación de horas extras"
                groups={groups}
                onClear={handleClear}
            />
        </>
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
