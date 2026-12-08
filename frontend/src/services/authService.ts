import axiosClient from '../api/axiosClient';
import { getApiErrorMessage } from '../utils/apiError';

export const loginUsuario = async (credentials: { username: string; password: string }) => {
    try {
        const response = await axiosClient.post('/auth/login', credentials);
        return response.data;
    } catch (error: unknown) {
        throw new Error(getApiErrorMessage(error, 'Error al iniciar sesión'));
    }
};
