import { useEffect, useState, useMemo, useRef, type KeyboardEvent } from 'react';
import { Search, Loader2, ShoppingBag } from 'lucide-react';
import { toast } from 'react-hot-toast';

import type { Producto } from '../types';
import { obtenerProductos } from '../services/productoService';
import { useCart } from '../context/CartContext';
import { useSession } from '../context/SessionContext';
import { OpeningModal } from '../components/CashControl/OpeningModal';

import { ProductCard } from '../components/ProductCard';
import { CartSidebar } from '../components/CartSidebar';
import { usePagination } from '../hooks/usePagination';
import { Pagination } from '../components/ui/Pagination';

export const POSPage = () => {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const searchInputRef = useRef<HTMLInputElement>(null);

    const { agregarProducto } = useCart();
    const { sesionActiva, isLoading: sessionLoading, abrirSesion } = useSession();

    useEffect(() => {
        cargarProductos();
    }, []);

    const cargarProductos = async () => {
        try {
            setLoading(true);
            const data = await obtenerProductos();
            setProductos(data);
        } catch (error) {
            console.error(error);
            toast.error('Error cargando catálogo de productos');
        } finally {
            setLoading(false);
        }
    };

    const productosFiltrados = useMemo(() => {
        if (!busqueda) return productos;
        const lower = busqueda.toLowerCase();
        return productos.filter(p =>
            p.nombre.toLowerCase().includes(lower) ||
            (p.sku || '').toLowerCase().includes(lower)
        );
    }, [productos, busqueda]);

    const pagination = usePagination(productosFiltrados, 20, busqueda);

    const handleAgregar = (producto: Producto) => {
        const agregado = agregarProducto(producto);
        if (!agregado) {
            toast.error(`Sin stock suficiente para ${producto.nombre}`);
            return;
        }
        toast.success(`${producto.nombre} agregado`, {
            position: 'bottom-center',
            duration: 1500,
            style: {
                background: '#333',
                color: '#fff',
                borderRadius: '10px'
            },
            icon: '🛒'
        });
    };

    // Soporte para lector de código de barras (Enter agrega coincidencia exacta de SKU o único resultado)
    const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key !== 'Enter') return;
        const term = busqueda.trim().toLowerCase();
        if (!term) return;

        const exactSkuMatch = productos.find(p => (p.sku || '').toLowerCase() === term);
        const targetProduct = exactSkuMatch || (productosFiltrados.length === 1 ? productosFiltrados[0] : null);

        if (targetProduct) {
            e.preventDefault();
            handleAgregar(targetProduct);
            setBusqueda('');
            searchInputRef.current?.focus();
        }
    };

    return (
        <div className="flex h-screen overflow-hidden font-sans">

            {/* --- Main Content Area (Products) --- */}
            <div className="flex-1 flex flex-col h-full overflow-hidden relative">
                {/* Header / Search Bar */}
                <div className="glass-panel p-6 border-b-0 shadow-xl z-20 m-4 rounded-3xl">
                    <div className="max-w-4xl mx-auto w-full">
                        <div className="flex items-center gap-3 mb-4">
                            <span className="h-1 w-6 bg-brand-primary-500 rounded-full"></span>
                            <h1 className="text-xl font-black text-white uppercase tracking-wider">Punto de Venta</h1>
                        </div>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                                <Search className="text-gray-500 group-focus-within:text-brand-primary-400 transition-colors" size={20} />
                            </div>
                            <input
                                ref={searchInputRef}
                                type="text"
                                placeholder="Buscar por nombre o escanear SKU y presionar Enter..."
                                className="
                                    w-full pl-12 pr-4 py-4
                                    bg-white/5 border border-white/5
                                    rounded-2xl text-white placeholder-gray-500 
                                    focus:outline-none focus:bg-white/10 focus:ring-4 focus:ring-brand-primary-500/10 focus:border-brand-primary-500/50
                                    transition-all duration-300
                                    shadow-inner
                                "
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                onKeyDown={handleSearchKeyDown}
                                autoFocus
                            />
                        </div>
                    </div>
                </div>

                {/* Product Grid */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 scroll-smooth">
                    {loading ? (
                        <div className="h-full flex flex-col items-center justify-center text-brand-primary-400">
                            <Loader2 className="animate-spin mb-4" size={48} strokeWidth={2.5} />
                            <p className="font-black uppercase tracking-widest text-xs animate-pulse">Consultando Inventario...</p>
                        </div>
                    ) : (
                        <div className="max-w-full mx-auto">
                            {productosFiltrados.length === 0 ? (
                                <div className="text-center py-20 text-gray-600">
                                    <ShoppingBag size={64} className="mx-auto mb-4 opacity-10" />
                                    <p className="text-lg font-bold">No se encontraron productos.</p>
                                    <button
                                        onClick={() => setBusqueda('')}
                                        className="mt-4 px-6 py-2 glass-card text-brand-primary-400 rounded-xl font-bold hover:bg-brand-primary-500 hover:text-white transition-all"
                                    >
                                        Limpiar búsqueda
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 mb-6">
                                        {pagination.paginatedItems.map((producto) => (
                                            <ProductCard
                                                key={producto.productoId}
                                                product={producto}
                                                onAdd={handleAgregar}
                                            />
                                        ))}
                                    </div>
                                    <div className="mb-10">
                                        <Pagination
                                            currentPage={pagination.currentPage}
                                            totalPages={pagination.totalPages}
                                            totalItems={pagination.totalItems}
                                            pageSize={pagination.pageSize}
                                            startIndex={pagination.startIndex}
                                            endIndex={pagination.endIndex}
                                            onPageChange={pagination.setPage}
                                            onPageSizeChange={pagination.setPageSize}
                                            pageSizeOptions={[12, 20, 40, 80]}
                                            itemLabel="productos"
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* --- Sidebar (Cart) --- */}
            <div className="w-[420px] h-full flex-shrink-0 z-30 m-4 ml-0">
                <CartSidebar onSaleCompleted={cargarProductos} />
            </div>

            {/* Session Guard */}
            {!sessionLoading && !sesionActiva && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm">
                    <OpeningModal onOpen={abrirSesion} />
                </div>
            )}
        </div>
    );
};
