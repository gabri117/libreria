export type StatusMarkState = 'idle' | 'loading' | 'success' | 'error';

interface StatusMarkProps {
    state: StatusMarkState;
    size?: number;
    className?: string;
}

/**
 * Indicador SVG animado que transiciona entre listo, cargando, éxito (check) y error.
 */
export const StatusMark = ({ state, size = 18, className = '' }: StatusMarkProps) => {
    if (state === 'loading') {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 24 24"
                fill="none"
                className={`animate-spin ${className}`}
                aria-hidden="true"
            >
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
                <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
        );
    }

    if (state === 'success') {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 24 24"
                fill="none"
                className={className}
                aria-hidden="true"
            >
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2.2" />
                <path
                    d="M8 12.5l2.8 2.8L16.5 9.5"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="animate-check-draw"
                />
            </svg>
        );
    }

    if (state === 'error') {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 24 24"
                fill="none"
                className={`animate-micro-shake ${className}`}
                aria-hidden="true"
            >
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.4" />
                <path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
        );
    }

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={className}
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2.4" strokeOpacity="0.85" />
            <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
    );
};
