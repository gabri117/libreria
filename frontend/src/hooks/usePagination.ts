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
 *
 * `resetKey` representa los criterios de búsqueda/filtro de la vista: cuando cambia,
 * se vuelve a la página 1 para que las primeras coincidencias siempre queden visibles.
 * Recargar los mismos datos (p. ej. tras editar un registro) NO reinicia la página.
 */
export function usePagination<T>(items: T[], initialPageSize = 15, resetKey: unknown = null): PaginationResult<T> {
    const [page, setPageState] = useState<number>(1);
    const [pageSize, setPageSizeState] = useState<number>(initialPageSize);
    const [lastResetKey, setLastResetKey] = useState<unknown>(resetKey);

    // Ajuste de estado derivado durante el render (patrón recomendado por React),
    // evita un render intermedio mostrando la página anterior.
    if (!Object.is(lastResetKey, resetKey)) {
        setLastResetKey(resetKey);
        setPageState(1);
    }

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
