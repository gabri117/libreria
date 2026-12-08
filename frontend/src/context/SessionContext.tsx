import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { SesionCaja } from '../types';
import { obtenerSesionActiva, abrirCaja as abrirCajaService, cerrarCaja as cerrarCajaService } from '../services/sesionService';
import { useAuth } from './AuthContext';
import { getApiErrorMessage } from '../utils/apiError';
import toast from 'react-hot-toast';

interface SessionContextType {
    sesionActiva: SesionCaja | null;
    isLoading: boolean;
    abrirSesion: (montoInicial: number) => Promise<void>;
    cerrarSesion: (montoFinalContado: number) => Promise<void>;
    verificarSesion: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export const SessionProvider = ({ children }: { children: ReactNode }) => {
    const { user } = useAuth();
    const [sesionActiva, setSesionActiva] = useState<SesionCaja | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const usuarioId = user?.usuarioId ?? null;

    const verificarSesion = useCallback(async () => {
        if (usuarioId === null) {
            setSesionActiva(null);
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        try {
            const sesion = await obtenerSesionActiva();
            setSesionActiva(sesion);
        } catch (error) {
            console.error('Error verificando sesión de caja', error);
            setSesionActiva(null);
            toast.error(getApiErrorMessage(error, 'No se pudo verificar el estado de la caja'));
        } finally {
            setIsLoading(false);
        }
    }, [usuarioId]);

    // Se vuelve a verificar cada vez que cambia el usuario autenticado
    // (login, logout o cambio de usuario), no solo al cargar la app.
    useEffect(() => {
        verificarSesion();
    }, [verificarSesion]);

    const abrirSesion = async (montoInicial: number) => {
        try {
            // El backend es idempotente: si ya existe una caja abierta, la devuelve.
            const sesion = await abrirCajaService({ montoInicial });
            setSesionActiva(sesion);
            toast.success('Caja abierta correctamente');
        } catch (error) {
            console.error(error);
            toast.error(getApiErrorMessage(error, 'Error al abrir la caja'));
            throw error;
        }
    };

    const cerrarSesion = async (montoFinalContado: number) => {
        if (!sesionActiva) return;
        try {
            await cerrarCajaService(sesionActiva.sesionId, { montoFinalContado });
            setSesionActiva(null);
            toast.success('Caja cerrada correctamente');
        } catch (error) {
            console.error(error);
            toast.error(getApiErrorMessage(error, 'Error al cerrar la caja'));
            throw error;
        }
    };

    return (
        <SessionContext.Provider value={{ sesionActiva, isLoading, abrirSesion, cerrarSesion, verificarSesion }}>
            {children}
        </SessionContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSession = () => {
    const context = useContext(SessionContext);
    if (!context) throw new Error('useSession must be used within a SessionProvider');
    return context;
};
