import axios from 'axios';
import axiosClient from '../api/axiosClient';
import type { SesionCaja, AperturaCajaDTO, CierreCajaDTO, MovimientoCaja } from '../types';

/**
 * Devuelve la caja abierta del usuario autenticado (el backend usa el token, no un id).
 * 404 significa "no hay caja abierta" → null. Cualquier otro error se relanza para
 * no confundir un fallo de red/servidor con una caja cerrada.
 */
export const obtenerSesionActiva = async (): Promise<SesionCaja | null> => {
    try {
        const response = await axiosClient.get<SesionCaja>('/sesiones/activa');
        return response.data;
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
            return null;
        }
        throw error;
    }
};

export const abrirCaja = async (data: AperturaCajaDTO): Promise<SesionCaja> => {
    const response = await axiosClient.post<SesionCaja>('/sesiones/abrir', data);
    return response.data;
};

export const cerrarCaja = async (sesionId: number, data: CierreCajaDTO): Promise<SesionCaja> => {
    const response = await axiosClient.post<SesionCaja>(`/sesiones/${sesionId}/cerrar`, data);
    return response.data;
};

export const obtenerHistorialSesiones = async (): Promise<SesionCaja[]> => {
    const response = await axiosClient.get<SesionCaja[]>('/sesiones/historial');
    return response.data;
};

export const registrarMovimiento = async (sesionId: number, data: MovimientoCaja): Promise<MovimientoCaja> => {
    const response = await axiosClient.post<MovimientoCaja>(`/sesiones/${sesionId}/movimientos`, data);
    return response.data;
};

export const obtenerMovimientos = async (sesionId: number): Promise<MovimientoCaja[]> => {
    const response = await axiosClient.get<MovimientoCaja[]>(`/sesiones/${sesionId}/movimientos`);
    return response.data;
};
