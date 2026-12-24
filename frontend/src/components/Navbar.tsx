import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
    ShoppingCart,
    Package,
    LogOut,
    BookOpen,
    Users,
    TrendingUp,
    Shield,
    Receipt,
    Wallet,
    Truck,
    ArrowLeftRight,
    SlidersHorizontal,
    ClipboardList,
    Sun,
    Moon,
    ChevronDown,
    Menu,
    X,
    LayoutGrid
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { StatusBadge } from './CashControl/StatusBadge';
import { ClosingModal } from './CashControl/ClosingModal';
import { CashMovementModal } from './CashControl/CashMovementModal';
import { SquishSwitch } from './ui/SquishSwitch';
import { WarmTooltip } from './ui/WarmTooltip';

const ADMIN_MENU_ITEMS = [
    { to: '/catalogos', label: 'Catálogos', description: 'Categorías, ubicaciones y proveedores', icon: BookOpen },
    { to: '/compras', label: 'Compras', description: 'Entradas de mercadería', icon: Truck },
    { to: '/ajustes', label: 'Ajustes', description: 'Mermas y conteo físico', icon: SlidersHorizontal },
    { to: '/usuarios', label: 'Usuarios', description: 'Personal y roles de acceso', icon: Shield },
    { to: '/auditoria', label: 'Auditoría', description: 'Bitácora del sistema', icon: ClipboardList },
];

export default function Navbar() {
    const location = useLocation();
    const { sesionActiva, cerrarSesion, verificarSesion } = useSession();
    const { user, logout } = useAuth();
    const { resolvedTheme, toggleTheme } = useTheme();
    const [isClosingModalOpen, setIsClosingModalOpen] = useState(false);
    const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
    const [isAdminMenuOpen, setIsAdminMenuOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const adminMenuRef = useRef<HTMLDivElement>(null);

    const isActive = (path: string) => location.pathname === path;
    const isAdmin = user?.rol === 'Administrador';
    const isAdminSubRouteActive = ADMIN_MENU_ITEMS.some(item => isActive(item.to));

    // Cerrar menús al hacer clic fuera o presionar Escape
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (adminMenuRef.current && !adminMenuRef.current.contains(event.target as Node)) {
                setIsAdminMenuOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsAdminMenuOpen(false);
                setIsMobileMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const handleLogoutClick = async () => {
        if (sesionActiva) {
            await verificarSesion();
            setIsClosingModalOpen(true);
        } else {
            logout();
        }
    };

    const navLinkClass = (path: string) =>
        `flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-lg transition-all duration-200 text-xs font-semibold whitespace-nowrap ${
            isActive(path)
                ? 'bg-brand-primary-500 text-white shadow-lg shadow-brand-primary-500/30'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
        }`;

    return (
        <header
            className="bg-[#0b1526] border-b border-[#1e2d4a] text-white shadow-md z-50 sticky top-0"
            style={{ colorScheme: 'dark' }}
        >
            <div className="max-w-full mx-auto px-3 sm:px-4 lg:px-6">
                <div className="flex items-center justify-between h-16 gap-2">
                    {/* Logo / Brand */}
                    <div className="flex items-center gap-2 shrink-0">
                        <img
                            src="/logo.png"
                            alt="Librería María y José"
                            className="h-10 sm:h-11 w-auto object-contain py-0.5"
                        />
                        <div className="hidden sm:flex flex-col leading-none">
                            <span className="text-sm font-black bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-300 whitespace-nowrap">
                                LIBRERÍA
                            </span>
                            <span className="text-[10px] font-bold text-brand-secondary-400 tracking-wider whitespace-nowrap">
                                MARÍA Y JOSÉ
                            </span>
                        </div>
                    </div>

                    {/* Desktop Navigation (cabe holgadamente en 1024px, 1280px, 1366px y 1920px sin recorte) */}
                    <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5">
                        <Link to="/" className={navLinkClass('/')}>
                            <TrendingUp className="h-4 w-4 shrink-0" />
                            Dashboard
                        </Link>

                        <Link to="/pos" className={navLinkClass('/pos')}>
                            <ShoppingCart className="h-4 w-4 shrink-0" />
                            POS
                        </Link>

                        <Link to="/ventas" className={navLinkClass('/ventas')}>
                            <Receipt className="h-4 w-4 shrink-0" />
                            Ventas
                        </Link>

                        <Link to="/caja" className={navLinkClass('/caja')}>
                            <Wallet className="h-4 w-4 shrink-0" />
                            Caja
                        </Link>

                        <Link to="/clientes" className={navLinkClass('/clientes')}>
                            <Users className="h-4 w-4 shrink-0" />
                            Clientes
                        </Link>

                        {isAdmin && (
                            <>
                                <Link to="/inventario" className={navLinkClass('/inventario')}>
                                    <Package className="h-4 w-4 shrink-0" />
                                    Inventario
                                </Link>

                                {/* Dropdown Administración / Gestión */}
                                <div className="relative" ref={adminMenuRef}>
                                    <button
                                        type="button"
                                        onClick={() => setIsAdminMenuOpen(open => !open)}
                                        aria-expanded={isAdminMenuOpen}
                                        aria-haspopup="menu"
                                        className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-lg transition-all duration-200 text-xs font-semibold whitespace-nowrap ${
                                            isAdminSubRouteActive || isAdminMenuOpen
                                                ? 'bg-brand-primary-500 text-white shadow-lg shadow-brand-primary-500/30'
                                                : 'text-slate-300 hover:text-white hover:bg-white/10'
                                        }`}
                                    >
                                        <LayoutGrid className="h-4 w-4 shrink-0" />
                                        <span>Gestión</span>
                                        <ChevronDown
                                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                                isAdminMenuOpen ? 'rotate-180' : ''
                                            }`}
                                        />
                                    </button>

                                    {isAdminMenuOpen && (
                                        <div
                                            role="menu"
                                            className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0f1c33] border border-[#24375a] shadow-2xl p-2 z-50"
                                        >
                                            {ADMIN_MENU_ITEMS.map(({ to, label, description, icon: Icon }) => {
                                                const active = isActive(to);
                                                return (
                                                    <Link
                                                        key={to}
                                                        to={to}
                                                        role="menuitem"
                                                        onClick={() => setIsAdminMenuOpen(false)}
                                                        className={`flex items-start gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                                                            active
                                                                ? 'bg-brand-primary-600 text-white'
                                                                : 'text-slate-200 hover:bg-white/10'
                                                        }`}
                                                    >
                                                        <Icon className="h-4 w-4 mt-0.5 shrink-0 text-brand-secondary-400" />
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold leading-tight">{label}</p>
                                                            <p className={`text-[10px] mt-0.5 ${active ? 'text-white/80' : 'text-slate-400'}`}>
                                                                {description}
                                                            </p>
                                                        </div>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </nav>

                    {/* Right Side: Theme toggle, Movements, Logout, StatusBadge, Mobile Menu */}
                    <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-3 shrink-0">
                        <WarmTooltip
                            label={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                            position="bottom"
                        >
                            <SquishSwitch
                                checked={resolvedTheme === 'dark'}
                                onChange={toggleTheme}
                                ariaLabel={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                                checkedIcon={<Moon className="h-3.5 w-3.5 text-brand-primary-700" />}
                                uncheckedIcon={<Sun className="h-3.5 w-3.5 text-amber-500" />}
                                activeClassName="bg-brand-primary-600"
                            />
                        </WarmTooltip>

                        {sesionActiva && (
                            <WarmTooltip label="Movimientos de caja (retiros/gastos/ingresos)" position="bottom">
                                <button
                                    onClick={async () => { await verificarSesion(); setIsMovementModalOpen(true); }}
                                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-all duration-200"
                                >
                                    <ArrowLeftRight className="h-4 w-4" />
                                    <span className="hidden 2xl:inline">Movimientos</span>
                                </button>
                            </WarmTooltip>
                        )}

                        <WarmTooltip label={sesionActiva ? 'Cerrar Caja para Salir' : 'Cerrar Sesión'} position="bottom">
                            <button
                                onClick={handleLogoutClick}
                                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                                    sesionActiva
                                        ? 'text-slate-300 hover:text-red-400 hover:bg-red-500/10'
                                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                                }`}
                            >
                                <LogOut className="h-4 w-4" />
                                <span className="hidden xl:inline">{sesionActiva ? 'Cerrar Caja' : 'Salir'}</span>
                            </button>
                        </WarmTooltip>

                        <div className="hidden sm:block pl-2 border-l border-[#24375a]">
                            <StatusBadge sesion={sesionActiva} />
                        </div>

                        {/* User Info Badge */}
                        <div className="hidden md:flex items-center gap-2 text-[10px] text-slate-300">
                            <div className="w-8 h-8 rounded-full bg-brand-primary-600 flex items-center justify-center text-white font-bold shrink-0">
                                {user?.nombreCompleto?.charAt(0) || 'U'}
                            </div>
                            <div className="hidden 2xl:block">
                                <p className="text-white font-bold leading-none mb-0.5">{user?.nombreCompleto}</p>
                                <p className="opacity-70">{user?.rol}</p>
                            </div>
                        </div>

                        {/* Mobile / Tablet Menu Button */}
                        <button
                            type="button"
                            onClick={() => setIsMobileMenuOpen(open => !open)}
                            aria-label="Abrir menú de navegación"
                            aria-expanded={isMobileMenuOpen}
                            className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10 transition-colors"
                        >
                            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile / Tablet Dropdown Menu */}
            {isMobileMenuOpen && (
                <div className="lg:hidden border-t border-[#1e2d4a] bg-[#0f1c33] px-4 py-4 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/')}>
                            <TrendingUp className="h-4 w-4" /> Dashboard
                        </Link>
                        <Link to="/pos" onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/pos')}>
                            <ShoppingCart className="h-4 w-4" /> POS
                        </Link>
                        <Link to="/ventas" onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/ventas')}>
                            <Receipt className="h-4 w-4" /> Ventas
                        </Link>
                        <Link to="/caja" onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/caja')}>
                            <Wallet className="h-4 w-4" /> Caja
                        </Link>
                        <Link to="/clientes" onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/clientes')}>
                            <Users className="h-4 w-4" /> Clientes
                        </Link>
                        {isAdmin && (
                            <Link to="/inventario" onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/inventario')}>
                                <Package className="h-4 w-4" /> Inventario
                            </Link>
                        )}
                    </div>

                    {isAdmin && (
                        <div className="pt-3 border-t border-[#1e2d4a]">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                                Gestión y Administración
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {ADMIN_MENU_ITEMS.map(({ to, label, icon: Icon }) => (
                                    <Link
                                        key={to}
                                        to={to}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={navLinkClass(to)}
                                    >
                                        <Icon className="h-4 w-4" /> {label}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {isMovementModalOpen && sesionActiva && (
                <CashMovementModal
                    sesion={sesionActiva}
                    onClose={() => setIsMovementModalOpen(false)}
                    onRegistrado={verificarSesion}
                />
            )}

            <ClosingModal
                isOpen={isClosingModalOpen}
                sesion={sesionActiva}
                onCloseSesion={async (monto) => {
                    await cerrarSesion(monto);
                    setIsClosingModalOpen(false);
                    logout();
                }}
                onCancel={() => setIsClosingModalOpen(false)}
            />
        </header>
    );
}
