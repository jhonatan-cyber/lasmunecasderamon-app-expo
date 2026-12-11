import { useCallback, useEffect, useMemo, useState } from 'react';
import type { OvertimeRecord } from '@/features/horas-extras/types/overtimeTypes';
import type {
    OvertimeSortField,
    OvertimeSortOrder,
    OvertimeStatusFilter,
    OvertimeUserRow,
} from '@/features/horas-extras/types/overtimeTable';

interface UseOvertimeAdminTableProps {
    overtime: OvertimeRecord[];
}

export function useOvertimeAdminTable({ overtime }: UseOvertimeAdminTableProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<OvertimeStatusFilter>('all');
    const [sortBy, setSortBy] = useState<OvertimeSortField>('fecha_crea');
    const [sortOrder, setSortOrder] = useState<OvertimeSortOrder>('desc');
    const [pageSize, setPageSize] = useState(10);
    const [page, setPage] = useState(1);

    const processedData = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();

        const filtered = (overtime || []).filter((item) => {
            const matchesSearch = !term || item.usuario.toLowerCase().includes(term);
            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'por_cobrar' && Number(item.estado) === 1) ||
                (statusFilter === 'cobrado' && Number(item.estado) === 0);
            return matchesSearch && matchesStatus;
        });

        const grouped = new Map<string, OvertimeUserRow>();
        filtered.forEach((item) => {
            const existing = grouped.get(item.usuario_id);
            if (existing) {
                existing.hora += Number(item.hora) || 0;

                if (Number(item.estado) === 1) {
                    existing.total += Number(item.total) || 0;
                }
                existing.registros += 1;
                if (new Date(item.fecha_crea) > new Date(existing.fecha_crea)) {
                    existing.fecha_crea = item.fecha_crea;
                }
            } else {
                grouped.set(item.usuario_id, {
                    ...item,
                    hora: Number(item.hora) || 0,
                    total: Number(item.estado) === 1 ? Number(item.total) || 0 : 0,
                    registros: 1,
                });
            }
        });

        const rows = Array.from(grouped.values());
        rows.sort((a, b) => {
            let aValue: number;
            let bValue: number;
            if (sortBy === 'fecha_crea' || sortBy === 'fecha_mod') {
                aValue = new Date((a[sortBy] as string | null) || 0).getTime();
                bValue = new Date((b[sortBy] as string | null) || 0).getTime();
            } else {
                aValue = Number(a[sortBy]) || 0;
                bValue = Number(b[sortBy]) || 0;
            }
            if (aValue === bValue) return 0;
            if (sortOrder === 'asc') return aValue > bValue ? 1 : -1;
            return aValue < bValue ? 1 : -1;
        });
        return rows;
    }, [overtime, searchTerm, statusFilter, sortBy, sortOrder]);

    const totalPages = Math.max(1, Math.ceil(processedData.length / pageSize));
    const currentPage = Math.min(totalPages, Math.max(1, page));

    useEffect(() => {
        setPage(1);
    }, [searchTerm, statusFilter, pageSize]);

    useEffect(() => {
        if (page !== currentPage) setPage(currentPage);
    }, [page, currentPage]);

    const paginatedData = useMemo(
        () => processedData.slice((currentPage - 1) * pageSize, currentPage * pageSize),
        [processedData, currentPage, pageSize],
    );

    const handleClearFilters = useCallback(() => {
        setSearchTerm('');
        setStatusFilter('all');
        setSortBy('fecha_crea');
        setSortOrder('desc');
        setPage(1);
    }, []);

    return {
        searchTerm,
        setSearchTerm,
        statusFilter,
        setStatusFilter,
        sortBy,
        setSortBy,
        sortOrder,
        setSortOrder,
        pageSize,
        setPageSize,
        page: currentPage,
        setPage,
        processedData,
        paginatedData,
        totalPages,
        handleClearFilters,
    };
}
