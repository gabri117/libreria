import axiosClient from '../api/axiosClient';
import type { UsuarioItem } from '../types';
import { getApiErrorMessage } from '../utils/apiError';

export interface CreateUsuarioPayload {
    nombreCompleto: string;
    username: string;
    password: string;
    rolId: number;
}

export interface UpdateUsuarioPayload {
    nombreCompleto: string;
    rolId: number;
    password?: string;
    activo?: boolean;
}

export const obtenerUsuarios = async (): Promise<UsuarioItem[]> => {
    try {
        const response = await axiosClient.get<UsuarioItem[]>('/usuarios');
        return response.data;
    } catch (error: unknown) {
        throw new Error(getApiErrorMessage(error, 'Error al cargar usuarios'));
    }
};

export const crearUsuario = async (usuario: CreateUsuarioPayload): Promise<UsuarioItem> => {
    try {
        const response = await axiosClient.post<UsuarioItem>('/usuarios', usuario);
        return response.data;
    } catch (error: unknown) {
        throw new Error(getApiErrorMessage(error, 'Error al crear usuario'));
    }
};

export const actualizarUsuario = async (id: number, usuario: UpdateUsuarioPayload): Promise<UsuarioItem> => {
    try {
        const response = await axiosClient.put<UsuarioItem>(`/usuarios/${id}`, usuario);
        return response.data;
    } catch (error: unknown) {
        throw new Error(getApiErrorMessage(error, 'Error al actualizar usuario'));
    }
};

export const cambiarEstadoUsuario = async (id: number, activo: boolean): Promise<UsuarioItem> => {
    try {
        const response = await axiosClient.patch<UsuarioItem>(`/usuarios/${id}/estado`, { activo });
        return response.data;
    } catch (error: unknown) {
        throw new Error(getApiErrorMessage(error, 'Error al cambiar estado del usuario'));
    }
};

export const ROLES = [
    { id: 1, nombre: 'Administrador' },
    { id: 2, nombre: 'Vendedor' }
];
