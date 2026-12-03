package com.libreria.libreria.service.impl;

import com.libreria.libreria.dto.AperturaCajaDTO;
import com.libreria.libreria.dto.CierreCajaDTO;
import com.libreria.libreria.dto.MovimientoCajaDTO;
import com.libreria.libreria.dto.SesionCajaDTO;
import com.libreria.libreria.exception.BusinessException;
import com.libreria.libreria.model.MovimientoCaja;
import com.libreria.libreria.model.SesionCaja;
import com.libreria.libreria.model.Usuario;
import com.libreria.libreria.model.enums.EstadoSesion;
import com.libreria.libreria.model.enums.EstadoVenta;
import com.libreria.libreria.model.enums.MetodoPago;
import com.libreria.libreria.model.enums.TipoAccion;
import com.libreria.libreria.model.enums.TipoMovimientoCaja;
import com.libreria.libreria.repository.MovimientoCajaRepository;
import com.libreria.libreria.repository.SesionCajaRepository;
import com.libreria.libreria.repository.UsuarioRepository;
import com.libreria.libreria.repository.VentaRepository;
import com.libreria.libreria.service.AuditLogService;
import com.libreria.libreria.service.SesionCajaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SesionCajaServiceImpl implements SesionCajaService {

        private final SesionCajaRepository sesionCajaRepository;
        private final UsuarioRepository usuarioRepository;
        private final VentaRepository ventaRepository;
        private final MovimientoCajaRepository movimientoCajaRepository;
        private final AuditLogService auditLogService;

        @Autowired
        public SesionCajaServiceImpl(SesionCajaRepository sesionCajaRepository, UsuarioRepository usuarioRepository,
                        VentaRepository ventaRepository, MovimientoCajaRepository movimientoCajaRepository,
                        AuditLogService auditLogService) {
                this.sesionCajaRepository = sesionCajaRepository;
                this.usuarioRepository = usuarioRepository;
                this.ventaRepository = ventaRepository;
                this.movimientoCajaRepository = movimientoCajaRepository;
                this.auditLogService = auditLogService;
        }

        @Override
        @Transactional(readOnly = true)
        public SesionCajaDTO obtenerSesionActiva(Integer usuarioId) {
                return sesionCajaRepository.findByUsuarioApertura_UsuarioIdAndEstado(usuarioId, EstadoSesion.Abierta)
                                .map(this::mapToDTO)
                                .orElse(null);
        }

        @Override
        @Transactional
        public SesionCajaDTO abrirSesion(AperturaCajaDTO dto) {
                // Idempotente: si el usuario ya tiene una caja abierta (por ejemplo, de un turno
                // anterior o porque el frontend no la detectó), se devuelve esa misma caja en
                // lugar de fallar. Así nunca quedan dos cajas abiertas para el mismo usuario.
                java.util.Optional<SesionCaja> existente = sesionCajaRepository
                                .findByUsuarioApertura_UsuarioIdAndEstado(dto.getUsuarioId(), EstadoSesion.Abierta);
                if (existente.isPresent()) {
                        return mapToDTO(existente.get());
                }

                Usuario usuario = usuarioRepository.findById(dto.getUsuarioId())
                                .orElseThrow(() -> new RuntimeException(
                                                "Usuario no encontrado con ID: " + dto.getUsuarioId()));

                SesionCaja nuevaSesion = SesionCaja.builder()
                                .usuarioApertura(usuario)
                                .fechaApertura(LocalDateTime.now())
                                .montoInicial(dto.getMontoInicial())
                                .estado(EstadoSesion.Abierta)
                                .build();

                return mapToDTO(sesionCajaRepository.save(nuevaSesion));
        }

        @Override
        @Transactional
        public SesionCajaDTO cerrarSesion(Integer sesionId, CierreCajaDTO dto, boolean esAdmin) {
                SesionCaja sesion = sesionCajaRepository.findByIdForUpdate(sesionId)
                                .orElseThrow(() -> new RuntimeException("Sesión no encontrada con ID: " + sesionId));

                if (sesion.getEstado() == EstadoSesion.Cerrada) {
                        throw new BusinessException("La sesión ya está cerrada.");
                }

                // Solo quien abrió la caja (o un administrador) puede cerrarla.
                verificarDuenoOAdmin(sesion, dto.getUsuarioId(), esAdmin,
                                "Solo el usuario que abrió la caja o un administrador puede cerrarla.");

                Usuario usuarioCierre = usuarioRepository.findById(dto.getUsuarioId())
                                .orElseThrow(() -> new RuntimeException(
                                                "Usuario no encontrado con ID: " + dto.getUsuarioId()));

                BigDecimal montoEsperado = calcularResumen(sesion).esperado();
                BigDecimal diferencia = dto.getMontoFinalContado().subtract(montoEsperado);

                sesion.setUsuarioCierre(usuarioCierre);
                sesion.setFechaCierre(LocalDateTime.now());
                sesion.setMontoFinalEsperado(montoEsperado);
                sesion.setMontoFinalContado(dto.getMontoFinalContado());
                sesion.setDiferencia(diferencia);
                sesion.setEstado(EstadoSesion.Cerrada);

                return mapToDTO(sesionCajaRepository.save(sesion));
        }

        @Override
        @Transactional(readOnly = true)
        public List<SesionCajaDTO> listarHistorialSesiones(Integer usuarioId, boolean esAdmin) {
                List<SesionCaja> sesiones = esAdmin
                                ? sesionCajaRepository.findAllByOrderByFechaAperturaDesc()
                                : sesionCajaRepository.findByUsuarioApertura_UsuarioIdOrderByFechaAperturaDesc(usuarioId);
                return sesiones.stream().map(this::mapToDTO).collect(Collectors.toList());
        }

        @Override
        @Transactional
        public MovimientoCajaDTO registrarMovimiento(Integer sesionId, MovimientoCajaDTO dto, Integer usuarioId,
                        boolean esAdmin) {
                SesionCaja sesion = sesionCajaRepository.findByIdForUpdate(sesionId)
                                .orElseThrow(() -> new RuntimeException("Sesión no encontrada con ID: " + sesionId));

                if (sesion.getEstado() != EstadoSesion.Abierta) {
                        throw new BusinessException("Solo se pueden registrar movimientos en una caja abierta.");
                }
                verificarDuenoOAdmin(sesion, usuarioId, esAdmin,
                                "Solo el usuario que abrió la caja o un administrador puede registrar movimientos.");

                BigDecimal monto = dto.getMonto().setScale(2, java.math.RoundingMode.HALF_UP);
                if (monto.compareTo(BigDecimal.ZERO) <= 0) {
                        throw new BusinessException("El monto debe ser mayor a 0.");
                }
                // No se puede sacar más efectivo del que el sistema espera que haya en la caja.
                if (dto.getTipo().esSalida()) {
                        BigDecimal disponible = calcularResumen(sesion).esperado();
                        if (monto.compareTo(disponible) > 0) {
                                throw new BusinessException("El monto supera el efectivo disponible en caja (Q"
                                                + disponible.setScale(2, java.math.RoundingMode.HALF_UP) + ").");
                        }
                }

                Usuario usuario = usuarioRepository.findById(usuarioId)
                                .orElseThrow(() -> new RuntimeException("Usuario no encontrado con ID: " + usuarioId));

                MovimientoCaja movimiento = movimientoCajaRepository.save(MovimientoCaja.builder()
                                .sesion(sesion)
                                .usuario(usuario)
                                .tipo(dto.getTipo())
                                .monto(monto)
                                .motivo(dto.getMotivo().trim())
                                .fecha(LocalDateTime.now())
                                .build());

                try {
                        auditLogService.logAccion(usuarioId, TipoAccion.CREATE, "MovimientoCaja",
                                        movimiento.getMovimientoId(),
                                        String.format("%s de Q%s en caja #%d: %s", dto.getTipo(), monto, sesionId,
                                                        movimiento.getMotivo()));
                } catch (Exception e) {
                        // La auditoría no debe impedir el registro del movimiento
                }

                return mapMovimiento(movimiento);
        }

        @Override
        @Transactional(readOnly = true)
        public List<MovimientoCajaDTO> listarMovimientos(Integer sesionId, Integer usuarioId, boolean esAdmin) {
                SesionCaja sesion = sesionCajaRepository.findById(sesionId)
                                .orElseThrow(() -> new RuntimeException("Sesión no encontrada con ID: " + sesionId));
                verificarDuenoOAdmin(sesion, usuarioId, esAdmin,
                                "No puedes consultar los movimientos de la caja de otro usuario.");
                return movimientoCajaRepository.findBySesion_SesionIdOrderByFechaDesc(sesionId).stream()
                                .map(this::mapMovimiento)
                                .collect(Collectors.toList());
        }

        private void verificarDuenoOAdmin(SesionCaja sesion, Integer usuarioId, boolean esAdmin, String mensaje) {
                if (!esAdmin && !sesion.getUsuarioApertura().getUsuarioId().equals(usuarioId)) {
                        throw new AccessDeniedException(mensaje);
                }
        }

        /** Desglose del efectivo de una caja abierta. */
        record ResumenCaja(BigDecimal inicial, BigDecimal ventasEfectivo, BigDecimal ingresos, BigDecimal egresos) {
                BigDecimal esperado() {
                        return inicial.add(ventasEfectivo).add(ingresos).subtract(egresos);
                }
        }

        private ResumenCaja calcularResumen(SesionCaja sesion) {
                List<MovimientoCaja> movimientos = movimientoCajaRepository
                                .findBySesion_SesionIdOrderByFechaDesc(sesion.getSesionId());
                BigDecimal ingresos = sumar(movimientos, false);
                BigDecimal egresos = sumar(movimientos, true);
                return new ResumenCaja(sesion.getMontoInicial(), calcularVentasEfectivo(sesion.getSesionId()),
                                ingresos, egresos);
        }

        private static BigDecimal sumar(List<MovimientoCaja> movimientos, boolean salidas) {
                return movimientos.stream()
                                .filter(m -> m.getTipo().esSalida() == salidas)
                                .map(MovimientoCaja::getMonto)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        /**
         * Efectivo que entró a la caja por ventas completadas de la sesión, incluyendo
         * la parte en efectivo de los pagos Mixtos. Ventas antiguas sin desglose:
         * Efectivo cuenta completo, el resto 0.
         */
        private BigDecimal calcularVentasEfectivo(Integer sesionId) {
                return ventaRepository.findBySesion_SesionIdAndEstado(sesionId, EstadoVenta.Completada).stream()
                                .map(v -> v.getMontoEfectivo() != null ? v.getMontoEfectivo()
                                                : (v.getMetodoPago() == MetodoPago.Efectivo
                                                                ? v.getMontoTotal()
                                                                : BigDecimal.ZERO))
                                .reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        private MovimientoCajaDTO mapMovimiento(MovimientoCaja m) {
                return MovimientoCajaDTO.builder()
                                .movimientoId(m.getMovimientoId())
                                .sesionId(m.getSesion().getSesionId())
                                .usuarioId(m.getUsuario().getUsuarioId())
                                .usuarioNombre(m.getUsuario().getNombreCompleto())
                                .tipo(m.getTipo())
                                .monto(m.getMonto())
                                .motivo(m.getMotivo())
                                .fecha(m.getFecha())
                                .build();
        }

        private SesionCajaDTO mapToDTO(SesionCaja sesion) {
                SesionCajaDTO.SesionCajaDTOBuilder builder = SesionCajaDTO.builder()
                                .sesionId(sesion.getSesionId())
                                .usuarioAperturaId(sesion.getUsuarioApertura().getUsuarioId())
                                .usuarioAperturaNombre(sesion.getUsuarioApertura().getNombreCompleto())
                                .fechaApertura(sesion.getFechaApertura())
                                .montoInicial(sesion.getMontoInicial())
                                .usuarioCierreId(sesion.getUsuarioCierre() != null
                                                ? sesion.getUsuarioCierre().getUsuarioId()
                                                : null)
                                .usuarioCierreNombre(
                                                sesion.getUsuarioCierre() != null
                                                                ? sesion.getUsuarioCierre().getNombreCompleto()
                                                                : null)
                                .fechaCierre(sesion.getFechaCierre())
                                .montoFinalEsperado(sesion.getMontoFinalEsperado())
                                .montoFinalContado(sesion.getMontoFinalContado())
                                .diferencia(sesion.getDiferencia())
                                .estado(sesion.getEstado());

                // Si la caja está abierta, el esperado y su desglose se calculan en tiempo real.
                // (Para cajas cerradas se usa el valor guardado y no se consulta nada más, así el
                // historial no hace consultas extra por cada caja.)
                if (sesion.getEstado() == EstadoSesion.Abierta) {
                        ResumenCaja resumen = calcularResumen(sesion);
                        builder.montoFinalEsperado(resumen.esperado())
                                        .totalVentasEfectivo(resumen.ventasEfectivo())
                                        .totalIngresos(resumen.ingresos())
                                        .totalEgresos(resumen.egresos());
                }
                return builder.build();
        }
}
