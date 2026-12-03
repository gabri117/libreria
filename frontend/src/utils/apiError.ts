import axios from 'axios';

/**
 * Extrae el mensaje de negocio que envía el backend (ErrorResponse.message).
 * Si no existe, devuelve el texto por defecto indicado.
 */
export const getApiErrorMessage = (error: unknown, fallback: string): string => {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data as { message?: unknown } | undefined;
        if (data && typeof data.message === 'string' && data.message.trim()) {
            return data.message;
        }
    }
    return fallback;
};
