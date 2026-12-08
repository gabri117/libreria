import { useMemo, useState } from 'react';

export interface PaginationResult<T> {
    paginatedItems: T[];
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    startIndex: number;
    endIndex: number;
    setPage: (page: number) => void;
    setPageSize: (size: number) => void;
}

/**
 * Hook reactivo de paginación en cliente con auto-ajuste de página.
 * Si se agregan, eliminan o filtran elementos, currentPage se ajusta automáticamente
 * dentro de [1, totalPages] sin efectos secundarios ni páginas vacías.
 */
export function usePagination<T>(items: T[], initialPageSize = 15): PaginationResult<T> {
    const [page, setPageState] = useState<number>(1);
    const [pageSize, setPageSizeState] = useState<number>(initialPageSize);

    const totalItems = items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.min(Math.max(1, page), totalPages);

    const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalItems);

    const paginatedItems = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return items.slice(start, start + pageSize);
    }, [items, currentPage, pageSize]);

    const setPage = (nextPage: number) => {
        const clamped = Math.min(Math.max(1, nextPage), totalPages);
        setPageState(clamped);
    };

    const setPageSize = (nextSize: number) => {
        setPageSizeState(nextSize);
        setPageState(1);
    };

    return {
        paginatedItems,
        currentPage,
        totalPages,
        totalItems,
        pageSize,
        startIndex,
        endIndex,
        setPage,
        setPageSize,
    };
}
