import { useState, type ReactNode } from 'react';

interface SquishSwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
    ariaLabel: string;
    checkedIcon?: ReactNode;
    uncheckedIcon?: ReactNode;
    activeClassName?: string;
}

/**
 * Switch táctil con efecto elástico ("squish") en el pulgar al alternar.
 */
export const SquishSwitch = ({
    checked,
    onChange,
    disabled = false,
    ariaLabel,
    checkedIcon,
    uncheckedIcon,
    activeClassName = 'bg-brand-primary-600',
}: SquishSwitchProps) => {
    const [squishKey, setSquishKey] = useState(0);

    const handleClick = () => {
        if (disabled) return;
        setSquishKey(k => k + 1);
        onChange(!checked);
    };

    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={ariaLabel}
            disabled={disabled}
            onClick={handleClick}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-250 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary-400 disabled:opacity-40 disabled:cursor-not-allowed ${
                checked ? activeClassName : 'bg-slate-600/60'
            }`}
        >
            <span
                key={squishKey}
                className={`flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-900 shadow-md transition-transform duration-250 ease-[cubic-bezier(0.34,1.5,0.64,1)] ${
                    squishKey > 0 ? 'animate-squish-thumb' : ''
                }`}
                style={{
                    transform: checked ? 'translateX(1.25rem)' : 'translateX(0)',
                }}
            >
                {checked ? checkedIcon : uncheckedIcon}
            </span>
        </button>
    );
};
