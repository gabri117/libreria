import { useEffect, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, Receipt, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import type { MovimientoCaja, SesionCaja, TipoMovimientoCaja } from '../../types';
import { obtenerMovimientos, registrarMovimiento } from '../../services/sesionService';
import { getApiErrorMessage } from '../../utils/apiError';
import { redondear } from '../../utils/money';
import { RubberSegment } from '../ui/RubberSegment';

interface CashMovementModalProps {
    sesion: SesionCaja;
    onClose: () => void;
    /** Se llama después de registrar un movimiento para refrescar el efectivo esperado. */
    onRegistrado: () => Promise<void> | void;
}

const TIPOS: { value: TipoMovimientoCaja; label: string; icon: React.ReactNode }[] = [
    { value: 'Retiro', label: 'Retiro', icon: <ArrowUpCircle size={14} /> },
    { value: 'Gasto', label: 'Gasto', icon: <Receipt size={14} /> },
    { value: 'Ingreso', label: 'Ingreso', icon: <ArrowDownCircle size={14} /> },
];

const AYUDA: Record<TipoMovimientoCaja, string> = {
    Retiro: 'Efectivo que se saca de la caja (depósito al banco, entrega al dueño).',
    Gasto: 'Pago en efectivo de la tienda (proveedor, limpieza, agua, mensajería).',
    Ingreso: 'Efectivo que se agrega a la caja (cambio adicional, fondo).',
};

/**
 * Registro de retiros, gastos e ingresos de efectivo durante el turno.
 * Se monta solo cuando está abierto, así el formulario empieza limpio cada vez.
 */
export const CashMovementModal = ({ sesion, onClose, onRegistrado }: CashMovementModalProps) => {
    const [tipo, setTipo] = useState<TipoMovimientoCaja>('Retiro');
    const [monto, setMonto] = useState('');
    const [motivo, setMotivo] = useState('');
    const [movimientos, setMovimientos] = useState<MovimientoCaja[]>([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        let activo = true;
        obtenerMovimientos(sesion.sesionId)
            .then((data) => { if (activo) setMovimientos(data); })
            .catch((error) => toast.error(getApiErrorMessage(error, 'No se pudieron cargar los movimientos')))
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, [sesion.sesionId]);

    const montoNum = monto.trim() === '' ? NaN : redondear(Number(monto));
    const disponible = Number(sesion.montoFinalEsperado ?? 0);
    const excedeDisponible = tipo !== 'Ingreso' && Number.isFinite(montoNum) && montoNum > disponible;
    const valido = Number.isFinite(montoNum) && montoNum > 0 && motivo.trim().length > 0 && !excedeDisponible;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!valido) return;
        setGuardando(true);
        try {
            const nuevo = await registrarMovimiento(sesion.sesionId, { tipo, monto: montoNum, motivo: motivo.trim() });
            setMovimientos((prev) => [nuevo, ...prev]);
            setMonto('');
            setMotivo('');
            toast.success(`${tipo} de Q${montoNum.toFixed(2)} registrado`);
            await onRegistrado();
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'No se pudo registrar el movimiento'));
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
            <div className="glass-panel border-white/5 rounded-[2rem] shadow-2xl w-full max-w-lg overflow-hidden relative max-h-[90vh] flex flex-col">
                <div className="p-8 pb-5 border-b border-white/5 flex items-start justify-between">
                    <div>
                        <h2 className="text-2xl font-black text-white uppercase tracking-tighter leading-none">Movimientos de Caja</h2>
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-2">
                            Efectivo esperado ahora: <span className="text-brand-primary-400">Q{disponible.toFixed(2)}</span>
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 text-gray-500 hover:text-white rounded-lg" aria-label="Cerrar">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-5 border-b border-white/5">
                    <div className="space-y-2">
                        <RubberSegment options={TIPOS} value={tipo} onChange={setTipo} size="sm" />
                        <p className="text-[11px] text-gray-500 ml-1">{AYUDA[tipo]}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-1 space-y-1">
                            <label htmlFor="mov-monto" className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Monto (Q)</label>
                            <input
                                id="mov-monto"
                                type="number"
                                min="0.01"
                                step="0.01"
                                required
                                value={monto}
                                onChange={(e) => setMonto(e.target.value)}
                                className="w-full px-3 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-black text-right focus:outline-none focus:border-brand-primary-500/50"
                                placeholder="0.00"
                                autoFocus
                            />
                        </div>
                        <div className="col-span-2 space-y-1">
                            <label htmlFor="mov-motivo" className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Motivo</label>
                            <input
                                id="mov-motivo"
                                type="text"
                                maxLength={200}
                                required
                                value={motivo}
                                onChange={(e) => setMotivo(e.target.value)}
                                className="w-full px-3 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-bold focus:outline-none focus:border-brand-primary-500/50"
                                placeholder="Ej. Pago a distribuidora de cuadernos"
                            />
                        </div>
                    </div>

                    {excedeDisponible && (
                        <p className="text-xs font-bold text-red-400">El monto supera el efectivo disponible en caja.</p>
                    )}

                    <button
                        type="submit"
                        disabled={!valido || guardando}
                        className="w-full py-3.5 bg-brand-primary-600 hover:bg-brand-primary-500 text-white rounded-xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 disabled:bg-white/5 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                    >
                        {guardando && <Loader2 size={16} className="animate-spin" />}
                        Registrar {tipo.toLowerCase()}
                    </button>
                </form>

                <div className="p-6 overflow-y-auto flex-1">
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3">Movimientos de este turno</p>
                    {cargando ? (
                        <div className="flex justify-center py-6 text-gray-500"><Loader2 className="animate-spin" /></div>
                    ) : movimientos.length === 0 ? (
                        <p className="text-sm text-gray-600 text-center py-6">Aún no hay movimientos.</p>
                    ) : (
                        <ul className="space-y-2">
                            {movimientos.map((m) => (
                                <li key={m.movimientoId} className="flex items-center justify-between gap-3 bg-white/5 rounded-xl px-4 py-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-white truncate">{m.motivo}</p>
                                        <p className="text-[10px] text-gray-500 uppercase tracking-wider">
                                            {m.tipo} • {m.fecha ? new Date(m.fecha).toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' }) : ''}
                                        </p>
                                    </div>
                                    <span className={`font-black whitespace-nowrap ${m.tipo === 'Ingreso' ? 'text-emerald-400' : 'text-red-400'}`}>
                                        {m.tipo === 'Ingreso' ? '+' : '−'}Q{Number(m.monto).toFixed(2)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};
