import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

// Ventana global "warm": si el usuario ya abrió un tooltip recientemente, los vecinos abren al instante.
let lastCloseTimestamp = 0;
const WARM_WINDOW_MS = 650;
const INITIAL_DELAY_MS = 320;

interface WarmTooltipProps {
    label: string;
    children: ReactNode;
    position?: 'top' | 'bottom';
}

export const WarmTooltip = ({ label, children, position = 'top' }: WarmTooltipProps) => {
    const [visible, setVisible] = useState(false);
    const timerRef = useRef<number | null>(null);
    const tooltipId = useId();

    const clearTimer = () => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    useEffect(() => clearTimer, []);

    const handleEnter = () => {
        clearTimer();
        const isWarm = Date.now() - lastCloseTimestamp < WARM_WINDOW_MS;
        if (isWarm) {
            setVisible(true);
        } else {
            timerRef.current = window.setTimeout(() => setVisible(true), INITIAL_DELAY_MS);
        }
    };

    const handleLeave = () => {
        clearTimer();
        if (visible) {
            lastCloseTimestamp = Date.now();
        }
        setVisible(false);
    };

    const posClasses =
        position === 'top'
            ? 'bottom-full left-1/2 -translate-x-1/2 mb-2'
            : 'top-full left-1/2 -translate-x-1/2 mt-2';

    return (
        <span
            className="relative inline-flex"
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
            onFocus={handleEnter}
            onBlur={handleLeave}
            aria-describedby={visible ? tooltipId : undefined}
        >
            {children}
            <span
                id={tooltipId}
                role="tooltip"
                className={`pointer-events-none absolute z-[90] whitespace-nowrap rounded-lg bg-[#0b1526] px-2.5 py-1 text-[11px] font-bold text-white shadow-lg border border-white/10 transition-all duration-150 ${posClasses} ${
                    visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                }`}
            >
                {label}
            </span>
        </span>
    );
};
