package com.libreria.libreria.controller;

import com.libreria.libreria.dto.EstadisticasVentasDTO;
import com.libreria.libreria.dto.ProductoMasVendidoDTO;
import com.libreria.libreria.dto.VentaDTO;
import com.libreria.libreria.dto.VentasPorMetodoDTO;
import com.libreria.libreria.model.Usuario;
import com.libreria.libreria.model.enums.EstadoVenta;
import com.libreria.libreria.model.enums.MetodoPago;
import com.libreria.libreria.service.VentaService;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ventas")
public class VentaController {

    private final VentaService ventaService;

    @Autowired
    public VentaController(VentaService ventaService) {
        this.ventaService = ventaService;
    }

    @PostMapping
    public ResponseEntity<VentaDTO> registrarVenta(
            @Valid @RequestBody VentaDTO ventaDTO,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        ventaDTO.setUsuarioId(usuarioAutenticado.getUsuarioId());
        VentaDTO nuevaVenta = ventaService.crearVenta(ventaDTO);
        return new ResponseEntity<>(nuevaVenta, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<VentaDTO>> listarVentas(@AuthenticationPrincipal Usuario usuarioAutenticado) {
        return new ResponseEntity<>(ventaService.listarVentas(filtroUsuario(usuarioAutenticado)), HttpStatus.OK);
    }

    @GetMapping("/{id}")
    public ResponseEntity<VentaDTO> obtenerVentaPorId(@PathVariable Integer id,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        VentaDTO venta = ventaService.obtenerVentaPorId(id);
        verificarAcceso(venta, usuarioAutenticado);
        return new ResponseEntity<>(venta, HttpStatus.OK);
    }

    @GetMapping("/filtrar")
    public ResponseEntity<List<VentaDTO>> filtrarVentas(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaFin,
            @RequestParam(required = false) Integer clienteId,
            @RequestParam(required = false) MetodoPago metodoPago,
            @RequestParam(required = false) EstadoVenta estado,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        List<VentaDTO> ventas = ventaService.filtrarVentas(fechaInicio, fechaFin, clienteId, metodoPago, estado,
                filtroUsuario(usuarioAutenticado));
        return new ResponseEntity<>(ventas, HttpStatus.OK);
    }

    @PutMapping("/{id}/anular")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<VentaDTO> anularVenta(
            @PathVariable Integer id,
            @RequestBody Map<String, Object> payload,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        String motivo = (String) payload.get("motivo");

        VentaDTO ventaAnulada = ventaService.anularVenta(id, usuarioAutenticado.getUsuarioId(), motivo);
        return new ResponseEntity<>(ventaAnulada, HttpStatus.OK);
    }

    @GetMapping("/estadisticas")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<EstadisticasVentasDTO> obtenerEstadisticas(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaFin) {
        EstadisticasVentasDTO estadisticas = ventaService.obtenerEstadisticas(fechaInicio, fechaFin);
        return new ResponseEntity<>(estadisticas, HttpStatus.OK);
    }

    @GetMapping("/productos-mas-vendidos")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<List<ProductoMasVendidoDTO>> obtenerProductosMasVendidos(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaFin,
            @RequestParam(required = false, defaultValue = "10") Integer limite) {
        List<ProductoMasVendidoDTO> productos = ventaService.obtenerProductosMasVendidos(fechaInicio, fechaFin, limite);
        return new ResponseEntity<>(productos, HttpStatus.OK);
    }

    @GetMapping("/ventas-por-metodo")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<List<VentasPorMetodoDTO>> obtenerVentasPorMetodo(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaFin) {
        List<VentasPorMetodoDTO> ventasPorMetodo = ventaService.obtenerVentasPorMetodo(fechaInicio, fechaFin);
        return new ResponseEntity<>(ventasPorMetodo, HttpStatus.OK);
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> descargarComprobantePdf(@PathVariable Integer id,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        verificarAcceso(ventaService.obtenerVentaPorId(id), usuarioAutenticado);
        byte[] pdfBytes = ventaService.generarReportePdf(id);

        org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
        headers.setContentType(org.springframework.http.MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "comprobante_venta_" + id + ".pdf");
        headers.setCacheControl("must-revalidate, post-check=0, pre-check=0");

        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }

    private boolean esAdmin(Usuario usuario) {
        return usuario != null && usuario.getRol() != null
                && "Administrador".equalsIgnoreCase(usuario.getRol().getNombre());
    }

    /** null = sin filtro (administrador); en otro caso, solo las ventas del propio cajero. */
    private Integer filtroUsuario(Usuario usuario) {
        return esAdmin(usuario) ? null : usuario.getUsuarioId();
    }

    /** Un cajero solo puede ver o descargar las ventas que él mismo registró. */
    private void verificarAcceso(VentaDTO venta, Usuario usuario) {
        if (!esAdmin(usuario) && !usuario.getUsuarioId().equals(venta.getUsuarioId())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "No puedes consultar ventas registradas por otro usuario.");
        }
    }
}
