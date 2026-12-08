import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ResolvedTheme = 'light' | 'dark';
type StoredScheme = 'light' | 'dark' | null;

interface ThemeContextType {
    resolvedTheme: ResolvedTheme;
    toggleTheme: () => void;
}

const STORAGE_KEY = 'color-scheme';
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const getSystemTheme = (): ResolvedTheme => {
    if (typeof window === 'undefined' || !window.matchMedia) return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const readStoredScheme = (): StoredScheme => {
    try {
        const value = localStorage.getItem(STORAGE_KEY);
        return value === 'light' || value === 'dark' ? value : null;
    } catch {
        return null;
    }
};

const syncMetaColorScheme = (stored: StoredScheme) => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
        meta.setAttribute('content', stored ?? 'light dark');
    }
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const [storedScheme, setStoredScheme] = useState<StoredScheme>(() => readStoredScheme());
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getSystemTheme());

    const resolvedTheme: ResolvedTheme = storedScheme ?? systemTheme;

    useEffect(() => {
        syncMetaColorScheme(storedScheme);
    }, [storedScheme]);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleSystemChange = (e: MediaQueryListEvent) => {
            setSystemTheme(e.matches ? 'dark' : 'light');
        };
        mediaQuery.addEventListener('change', handleSystemChange);

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY) {
                setStoredScheme(readStoredScheme());
            }
        };
        window.addEventListener('storage', handleStorageChange);

        return () => {
            mediaQuery.removeEventListener('change', handleSystemChange);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    // Toggle de 2 estados: si el destino coincide con el sistema, elimina la preferencia guardada
    // para volver a seguir al SO automáticamente.
    const toggleTheme = () => {
        const target: ResolvedTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
        const currentSystem = getSystemTheme();
        const nextStored: StoredScheme = target === currentSystem ? null : target;

        try {
            if (nextStored === null) {
                localStorage.removeItem(STORAGE_KEY);
            } else {
                localStorage.setItem(STORAGE_KEY, nextStored);
            }
        } catch {
            // Aplica el tema en memoria aunque localStorage esté bloqueado
        }

        setStoredScheme(nextStored);
    };

    return (
        <ThemeContext.Provider value={{ resolvedTheme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = (): ThemeContextType => {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider');
    return ctx;
};
