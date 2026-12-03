import type { ReactNode } from 'react';

export interface RubberSegmentOption<T extends string> {
    value: T;
    label: string;
    icon?: ReactNode;
}

interface RubberSegmentProps<T extends string> {
    options: RubberSegmentOption<T>[];
    value: T;
    onChange: (value: T) => void;
    className?: string;
    size?: 'sm' | 'md';
}

/**
 * Selector segmentado con indicador elástico (CSS puro, 60fps).
 */
export function RubberSegment<T extends string>({
    options,
    value,
    onChange,
    className = '',
    size = 'md',
}: RubberSegmentProps<T>) {
    const activeIndex = Math.max(0, options.findIndex(o => o.value === value));
    const count = Math.max(options.length, 1);

    return (
        <div
            role="radiogroup"
            className={`relative grid p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] select-none ${className}`}
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
        >
            {/* Indicador deslizable con curva spring */}
            <div
                aria-hidden="true"
                className="absolute top-1 bottom-1 left-1 rounded-lg bg-brand-primary-600 shadow-md shadow-brand-primary-600/25 pointer-events-none transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
                style={{
                    width: `calc((100% - 0.5rem) / ${count})`,
                    transform: `translateX(${activeIndex * 100}%)`,
                }}
            />

            {options.map(option => {
                const isActive = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        onClick={() => onChange(option.value)}
                        className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg font-black uppercase tracking-wider transition-colors duration-200 active:scale-[0.97] ${
                            size === 'sm' ? 'py-2 px-2.5 text-[11px]' : 'py-2.5 px-3 text-xs'
                        } ${
                            isActive
                                ? 'text-white'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        {option.icon}
                        <span>{option.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
