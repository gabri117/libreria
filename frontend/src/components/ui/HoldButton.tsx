import { useEffect, useRef, useState, type ReactNode } from 'react';

interface HoldButtonProps {
    onConfirm: () => void | Promise<void>;
    durationMs?: number;
    disabled?: boolean;
    loading?: boolean;
    label: string;
    holdingLabel?: string;
    loadingLabel?: string;
    icon?: ReactNode;
    variant?: 'danger' | 'primary';
    className?: string;
}

/**
 * Botón "mantener presionado para confirmar" para acciones críticas/irreversibles
 * (ej. Anular Venta o Cerrar Caja), previniendo clics accidentales.
 */
export const HoldButton = ({
    onConfirm,
    durationMs = 900,
    disabled = false,
    loading = false,
    label,
    holdingLabel = 'Mantén presionado...',
    loadingLabel = 'Procesando...',
    icon,
    variant = 'danger',
    className = '',
}: HoldButtonProps) => {
    const [holding, setHolding] = useState(false);
    const timerRef = useRef<number | null>(null);
    const triggeredRef = useRef(false);

    const cancelHold = () => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        setHolding(false);
    };

    useEffect(() => cancelHold, []);

    const startHold = () => {
        if (disabled || loading) return;
        triggeredRef.current = false;
        setHolding(true);
        timerRef.current = window.setTimeout(() => {
            triggeredRef.current = true;
            setHolding(false);
            timerRef.current = null;
            onConfirm();
        }, durationMs);
    };

    const baseBg =
        variant === 'danger'
            ? 'bg-red-600 hover:bg-red-700 text-white border-red-500/40'
            : 'bg-brand-primary-600 hover:bg-brand-primary-700 text-white border-brand-primary-500/40';

    const fillBg = variant === 'danger' ? 'bg-red-900/55' : 'bg-brand-primary-900/45';

    return (
        <button
            type="button"
            disabled={disabled || loading}
            onPointerDown={startHold}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault();
                    startHold();
                }
            }}
            onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                    cancelHold();
                }
            }}
            className={`relative overflow-hidden select-none border transition-transform active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed ${baseBg} ${className}`}
            title="Mantén presionado para confirmar"
        >
            {/* Barra de llenado progresivo */}
            <span
                aria-hidden="true"
                className={`absolute inset-0 origin-left pointer-events-none ${fillBg}`}
                style={{
                    transform: holding ? 'scaleX(1)' : 'scaleX(0)',
                    transition: holding
                        ? `transform ${durationMs}ms linear`
                        : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
            />

            <span className="relative z-10 flex items-center justify-center gap-2">
                {icon}
                <span>{loading ? loadingLabel : holding ? holdingLabel : label}</span>
            </span>
        </button>
    );
};
