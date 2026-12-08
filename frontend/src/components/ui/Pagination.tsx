import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    startIndex: number;
    endIndex: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    pageSizeOptions?: number[];
    itemLabel?: string;
}

const buildPageNumbers = (current: number, total: number): (number | 'ellipsis')[] => {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis')[] = [1];
    if (current > 3) pages.push('ellipsis');

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let p = start; p <= end; p++) {
        pages.push(p);
    }

    if (current < total - 2) pages.push('ellipsis');
    pages.push(total);
    return pages;
};

export const Pagination = ({
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    startIndex,
    endIndex,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 15, 25, 50, 100],
    itemLabel = 'registros',
}: PaginationProps) => {
    if (totalItems === 0) return null;

    const pages = buildPageNumbers(currentPage, totalPages);

    return (
        <div className="mt-4 px-5 py-3.5 glass-panel rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-start">
                <span className="font-bold text-[var(--text-muted)]">
                    Mostrando <strong className="text-[var(--text-primary)]">{startIndex}–{endIndex}</strong> de{' '}
                    <strong className="text-[var(--text-primary)]">{totalItems}</strong> {itemLabel}
                </span>

                <label className="flex items-center gap-2 font-bold text-[var(--text-muted)]">
                    <span>Por página:</span>
                    <select
                        value={pageSize}
                        onChange={(e) => onPageSizeChange(Number(e.target.value))}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)] text-[var(--text-primary)] font-bold focus:outline-none focus:border-brand-primary-500"
                    >
                        {pageSizeOptions.map(opt => (
                            <option key={opt} value={opt}>
                                {opt}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => onPageChange(currentPage - 1)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-brand-primary-600 hover:text-white disabled:opacity-35 disabled:hover:bg-[var(--bg-subtle)] disabled:hover:text-[var(--text-primary)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-bold flex items-center gap-1 transition-colors"
                >
                    <ChevronLeft size={14} />
                    Anterior
                </button>

                <div className="flex items-center gap-1">
                    {pages.map((p, idx) =>
                        p === 'ellipsis' ? (
                            <span key={`e-${idx}`} className="px-2 text-[var(--text-muted)] font-bold select-none">
                                …
                            </span>
                        ) : (
                            <button
                                key={p}
                                type="button"
                                onClick={() => onPageChange(p)}
                                aria-current={p === currentPage ? 'page' : undefined}
                                className={`min-w-[32px] h-8 px-2 rounded-xl font-black transition-all border ${
                                    p === currentPage
                                        ? 'bg-brand-primary-600 text-white border-brand-primary-600 shadow-sm'
                                        : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-brand-primary-500'
                                }`}
                            >
                                {p}
                            </button>
                        )
                    )}
                </div>

                <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => onPageChange(currentPage + 1)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-brand-primary-600 hover:text-white disabled:opacity-35 disabled:hover:bg-[var(--bg-subtle)] disabled:hover:text-[var(--text-primary)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-bold flex items-center gap-1 transition-colors"
                >
                    Siguiente
                    <ChevronRight size={14} />
                </button>
            </div>
        </div>
    );
};
