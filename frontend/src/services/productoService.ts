import axiosClient from '../api/axiosClient';
import type { Producto, ProductoFormData, Categoria, Ubicacion } from '../types';

interface ProductoApiDTO {
    productoId: number;
    nombre: string;
    sku: string;
    precioVenta: number;
    precioMayorista: number;
    precioCosto: number;
    cantidadStock: number;
    categoriaId: number;
    categoriaNombre?: string;
    ubicacionId: number;
    ubicacionNombre?: string;
    descripcion?: string;
    activo?: boolean;
}

// Aux para mapear DTO plano a objeto Producto anidado
const mapProducto = (data: ProductoApiDTO): Producto => ({
    productoId: data.productoId,
    nombre: data.nombre,
    sku: data.sku,
    precioVenta: data.precioVenta,
    precioMayorista: data.precioMayorista,
    precioCosto: data.precioCosto,
    cantidadStock: data.cantidadStock,
    descripcion: data.descripcion,
    activo: data.activo,
    categoria: {
        categoriaId: data.categoriaId,
        nombre: data.categoriaNombre || 'Sin Categoría'
    },
    ubicacion: {
        ubicacionId: data.ubicacionId,
        nombreCorto: data.ubicacionNombre || 'Sin Ubicación',
        descripcion: ''
    }
});

// Productos
export const obtenerProductos = async (): Promise<Producto[]> => {
    const response = await axiosClient.get<ProductoApiDTO[]>('/productos');
    return response.data.map(mapProducto);
};

export const obtenerProductoPorId = async (id: number): Promise<Producto> => {
    const response = await axiosClient.get<ProductoApiDTO>(`/productos/${id}`);
    return mapProducto(response.data);
};

export const crearProducto = async (producto: ProductoFormData): Promise<Producto> => {
    const payload = {
        nombre: producto.nombre,
        sku: producto.sku,
        precioVenta: producto.precioVenta,
        precioMayorista: producto.precioMayorista,
        precioCosto: producto.precioCosto,
        cantidadStock: producto.cantidadStock,
        categoriaId: producto.categoriaId,
        ubicacionId: producto.ubicacionId,
        descripcion: producto.descripcion
    };
    const response = await axiosClient.post<ProductoApiDTO>('/productos', payload);
    return mapProducto(response.data);
};

export const actualizarProducto = async (id: number, producto: ProductoFormData): Promise<Producto> => {
    const payload = {
        nombre: producto.nombre,
        sku: producto.sku,
        precioVenta: producto.precioVenta,
        precioMayorista: producto.precioMayorista,
        precioCosto: producto.precioCosto,
        cantidadStock: producto.cantidadStock,
        categoriaId: producto.categoriaId,
        ubicacionId: producto.ubicacionId,
        descripcion: producto.descripcion
    };
    const response = await axiosClient.put<ProductoApiDTO>(`/productos/${id}`, payload);
    return mapProducto(response.data);
};

export const eliminarProducto = async (id: number): Promise<void> => {
    await axiosClient.delete(`/productos/${id}`);
};

// Categorías
export const obtenerCategorias = async (): Promise<Categoria[]> => {
    const response = await axiosClient.get<Categoria[]>('/categorias');
    return response.data;
};

// Ubicaciones
export const obtenerUbicaciones = async (): Promise<Ubicacion[]> => {
    const response = await axiosClient.get<Ubicacion[]>('/ubicaciones');
    return response.data;
};
