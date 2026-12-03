package com.libreria.libreria.service.impl;

import com.libreria.libreria.dto.AperturaCajaDTO;
import com.libreria.libreria.dto.CierreCajaDTO;
import com.libreria.libreria.dto.SesionCajaDTO;
import com.libreria.libreria.model.Rol;
import com.libreria.libreria.model.SesionCaja;
import com.libreria.libreria.model.Usuario;
import com.libreria.libreria.model.Venta;
import com.libreria.libreria.model.enums.EstadoSesion;
import com.libreria.libreria.model.enums.EstadoVenta;
import com.libreria.libreria.model.enums.MetodoPago;
import com.libreria.libreria.repository.SesionCajaRepository;
import com.libreria.libreria.repository.UsuarioRepository;
import com.libreria.libreria.repository.VentaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SesionCajaServiceImplTest {

    @Mock private SesionCajaRepository sesionCajaRepository;
    @Mock private UsuarioRepository usuarioRepository;
    @Mock private VentaRepository ventaRepository;
    @Mock private com.libreria.libreria.repository.MovimientoCajaRepository movimientoCajaRepository;
    @Mock private com.libreria.libreria.service.AuditLogService auditLogService;

    @InjectMocks
    private SesionCajaServiceImpl sesionCajaService;

    private Usuario vendedor;
    private Usuario otroVendedor;
    private SesionCaja sesionAbierta;

    @BeforeEach
    void setUp() {
        vendedor = Usuario.builder()
                .usuarioId(1)
                .nombreCompleto("Vendedor Uno")
                .username("vendedor1")
                .rol(Rol.builder().rolId(2).nombre("Vendedor").build())
                .build();

        otroVendedor = Usuario.builder()
                .usuarioId(2)
                .nombreCompleto("Vendedor Dos")
                .username("vendedor2")
                .rol(Rol.builder().rolId(2).nombre("Vendedor").build())
                .build();

        sesionAbierta = SesionCaja.builder()
                .sesionId(10)
                .usuarioApertura(vendedor)
                .montoInicial(new BigDecimal("100.00"))
                .estado(EstadoSesion.Abierta)
                .build();
    }

    @Test
    void abrirSesion_cuandoYaHayCajaAbierta_devuelveLaExistenteSinCrearOtra() {
        when(sesionCajaRepository.findByUsuarioApertura_UsuarioIdAndEstado(1, EstadoSesion.Abierta))
                .thenReturn(Optional.of(sesionAbierta));
        when(ventaRepository.findBySesion_SesionIdAndEstado(10, EstadoVenta.Completada)).thenReturn(List.of());

        SesionCajaDTO resultado = sesionCajaService.abrirSesion(
                AperturaCajaDTO.builder().usuarioId(1).montoInicial(new BigDecimal("50.00")).build());

        assertEquals(10, resultado.getSesionId());
        assertEquals(0, new BigDecimal("100.00").compareTo(resultado.getMontoInicial()));
        verify(sesionCajaRepository, never()).save(any());
    }

    @Test
    void cerrarSesion_porOtroVendedor_esRechazado() {
        when(sesionCajaRepository.findByIdForUpdate(10)).thenReturn(Optional.of(sesionAbierta));

        CierreCajaDTO dto = CierreCajaDTO.builder().usuarioId(2).montoFinalContado(new BigDecimal("100.00")).build();

        assertThrows(AccessDeniedException.class, () -> sesionCajaService.cerrarSesion(10, dto, false));
        verify(sesionCajaRepository, never()).save(any());
    }

    @Test
    void cerrarSesion_porAdministrador_esPermitido() {
        when(sesionCajaRepository.findByIdForUpdate(10)).thenReturn(Optional.of(sesionAbierta));
        when(usuarioRepository.findById(2)).thenReturn(Optional.of(otroVendedor));
        when(ventaRepository.findBySesion_SesionIdAndEstado(10, EstadoVenta.Completada)).thenReturn(List.of());
        when(sesionCajaRepository.save(any(SesionCaja.class))).thenAnswer(inv -> inv.getArgument(0));

        CierreCajaDTO dto = CierreCajaDTO.builder().usuarioId(2).montoFinalContado(new BigDecimal("100.00")).build();
        SesionCajaDTO resultado = sesionCajaService.cerrarSesion(10, dto, true);

        assertEquals(EstadoSesion.Cerrada, resultado.getEstado());
    }

    @Test
    void cerrarSesion_sumaEfectivoDeVentasMixtasYLegacy() {
        Venta efectivo = Venta.builder().metodoPago(MetodoPago.Efectivo)
                .montoTotal(new BigDecimal("40.00")).montoEfectivo(new BigDecimal("40.00")).build();
        Venta tarjeta = Venta.builder().metodoPago(MetodoPago.Tarjeta)
                .montoTotal(new BigDecimal("80.00")).montoEfectivo(BigDecimal.ZERO).build();
        Venta mixta = Venta.builder().metodoPago(MetodoPago.Mixto)
                .montoTotal(new BigDecimal("60.00")).montoEfectivo(new BigDecimal("25.00")).build();
        // Venta antigua sin desglose guardado: Efectivo cuenta completo
        Venta legacy = Venta.builder().metodoPago(MetodoPago.Efectivo)
                .montoTotal(new BigDecimal("10.00")).build();

        when(sesionCajaRepository.findByIdForUpdate(10)).thenReturn(Optional.of(sesionAbierta));
        when(usuarioRepository.findById(1)).thenReturn(Optional.of(vendedor));
        when(ventaRepository.findBySesion_SesionIdAndEstado(10, EstadoVenta.Completada))
                .thenReturn(List.of(efectivo, tarjeta, mixta, legacy));
        when(sesionCajaRepository.save(any(SesionCaja.class))).thenAnswer(inv -> inv.getArgument(0));

        // Esperado = 100 inicial + 40 + 0 + 25 + 10 = 175
        CierreCajaDTO dto = CierreCajaDTO.builder().usuarioId(1).montoFinalContado(new BigDecimal("175.00")).build();
        SesionCajaDTO resultado = sesionCajaService.cerrarSesion(10, dto, false);

        assertEquals(0, new BigDecimal("175.00").compareTo(resultado.getMontoFinalEsperado()));
        assertEquals(0, BigDecimal.ZERO.compareTo(resultado.getDiferencia()));
    }

    @Test
    void calcularMontoEfectivo_validaElDesgloseMixto() {
        BigDecimal total = new BigDecimal("50.00");

        assertEquals(total, VentaServiceImpl.calcularMontoEfectivo(MetodoPago.Efectivo, total, null));
        assertEquals(BigDecimal.ZERO, VentaServiceImpl.calcularMontoEfectivo(MetodoPago.Tarjeta, total, null));
        assertEquals(0, new BigDecimal("20.00").compareTo(
                VentaServiceImpl.calcularMontoEfectivo(MetodoPago.Mixto, total, new BigDecimal("20"))));

        assertThrows(IllegalArgumentException.class,
                () -> VentaServiceImpl.calcularMontoEfectivo(MetodoPago.Mixto, total, null));
        assertThrows(IllegalArgumentException.class,
                () -> VentaServiceImpl.calcularMontoEfectivo(MetodoPago.Mixto, total, new BigDecimal("50.00")));
    }

    @Test
    void cerrarSesion_incluyeIngresosRetirosYGastos() {
        com.libreria.libreria.model.MovimientoCaja ingreso = com.libreria.libreria.model.MovimientoCaja.builder()
                .tipo(com.libreria.libreria.model.enums.TipoMovimientoCaja.Ingreso).monto(new BigDecimal("50.00")).build();
        com.libreria.libreria.model.MovimientoCaja retiro = com.libreria.libreria.model.MovimientoCaja.builder()
                .tipo(com.libreria.libreria.model.enums.TipoMovimientoCaja.Retiro).monto(new BigDecimal("30.00")).build();
        com.libreria.libreria.model.MovimientoCaja gasto = com.libreria.libreria.model.MovimientoCaja.builder()
                .tipo(com.libreria.libreria.model.enums.TipoMovimientoCaja.Gasto).monto(new BigDecimal("15.50")).build();

        when(sesionCajaRepository.findByIdForUpdate(10)).thenReturn(Optional.of(sesionAbierta));
        when(usuarioRepository.findById(1)).thenReturn(Optional.of(vendedor));
        when(ventaRepository.findBySesion_SesionIdAndEstado(10, EstadoVenta.Completada)).thenReturn(List.of());
        when(movimientoCajaRepository.findBySesion_SesionIdOrderByFechaDesc(10))
                .thenReturn(List.of(ingreso, retiro, gasto));
        when(sesionCajaRepository.save(any(SesionCaja.class))).thenAnswer(inv -> inv.getArgument(0));

        // Esperado = 100 + 50 - 30 - 15.50 = 104.50
        CierreCajaDTO dto = CierreCajaDTO.builder().usuarioId(1).montoFinalContado(new BigDecimal("104.50")).build();
        SesionCajaDTO resultado = sesionCajaService.cerrarSesion(10, dto, false);

        assertEquals(0, new BigDecimal("104.50").compareTo(resultado.getMontoFinalEsperado()));
        assertEquals(0, BigDecimal.ZERO.compareTo(resultado.getDiferencia()));
    }

    @Test
    void registrarMovimiento_retiroMayorAlEfectivoDisponible_esRechazado() {
        when(sesionCajaRepository.findByIdForUpdate(10)).thenReturn(Optional.of(sesionAbierta));
        when(ventaRepository.findBySesion_SesionIdAndEstado(10, EstadoVenta.Completada)).thenReturn(List.of());

        com.libreria.libreria.dto.MovimientoCajaDTO dto = com.libreria.libreria.dto.MovimientoCajaDTO.builder()
                .tipo(com.libreria.libreria.model.enums.TipoMovimientoCaja.Retiro)
                .monto(new BigDecimal("150.00"))
                .motivo("Depósito al banco")
                .build();

        assertThrows(com.libreria.libreria.exception.BusinessException.class,
                () -> sesionCajaService.registrarMovimiento(10, dto, 1, false));
        verify(movimientoCajaRepository, never()).save(any());
    }

    @Test
    void registrarMovimiento_enCajaDeOtroUsuario_esRechazado() {
        when(sesionCajaRepository.findByIdForUpdate(10)).thenReturn(Optional.of(sesionAbierta));

        com.libreria.libreria.dto.MovimientoCajaDTO dto = com.libreria.libreria.dto.MovimientoCajaDTO.builder()
                .tipo(com.libreria.libreria.model.enums.TipoMovimientoCaja.Gasto)
                .monto(new BigDecimal("10.00"))
                .motivo("Agua pura")
                .build();

        assertThrows(AccessDeniedException.class, () -> sesionCajaService.registrarMovimiento(10, dto, 2, false));
    }
}
