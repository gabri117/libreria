package com.libreria.libreria.controller;

import com.libreria.libreria.dto.AperturaCajaDTO;
import com.libreria.libreria.dto.CierreCajaDTO;
import com.libreria.libreria.dto.MovimientoCajaDTO;
import com.libreria.libreria.dto.SesionCajaDTO;
import com.libreria.libreria.model.Usuario;
import com.libreria.libreria.service.SesionCajaService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sesiones")
public class SesionCajaController {

    private final SesionCajaService sesionCajaService;

    @Autowired
    public SesionCajaController(SesionCajaService sesionCajaService) {
        this.sesionCajaService = sesionCajaService;
    }

    @GetMapping("/activa")
    public ResponseEntity<SesionCajaDTO> obtenerSesionActiva(
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        SesionCajaDTO sesion = sesionCajaService.obtenerSesionActiva(usuarioAutenticado.getUsuarioId());
        if (sesion == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(sesion);
    }

    @PostMapping("/abrir")
    public ResponseEntity<SesionCajaDTO> abrirSesion(
            @Valid @RequestBody AperturaCajaDTO dto,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        dto.setUsuarioId(usuarioAutenticado.getUsuarioId());
        return new ResponseEntity<>(sesionCajaService.abrirSesion(dto), HttpStatus.CREATED);
    }

    @PostMapping("/{id}/cerrar")
    public ResponseEntity<SesionCajaDTO> cerrarSesion(
            @PathVariable Integer id,
            @Valid @RequestBody CierreCajaDTO dto,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        dto.setUsuarioId(usuarioAutenticado.getUsuarioId());
        return ResponseEntity.ok(sesionCajaService.cerrarSesion(id, dto, esAdmin(usuarioAutenticado)));
    }

    @GetMapping("/historial")
    public ResponseEntity<List<SesionCajaDTO>> listarHistorial(
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        return ResponseEntity.ok(
                sesionCajaService.listarHistorialSesiones(usuarioAutenticado.getUsuarioId(),
                        esAdmin(usuarioAutenticado)));
    }

    @PostMapping("/{id}/movimientos")
    public ResponseEntity<MovimientoCajaDTO> registrarMovimiento(
            @PathVariable Integer id,
            @Valid @RequestBody MovimientoCajaDTO dto,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        return new ResponseEntity<>(sesionCajaService.registrarMovimiento(id, dto,
                usuarioAutenticado.getUsuarioId(), esAdmin(usuarioAutenticado)), HttpStatus.CREATED);
    }

    @GetMapping("/{id}/movimientos")
    public ResponseEntity<List<MovimientoCajaDTO>> listarMovimientos(
            @PathVariable Integer id,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        return ResponseEntity.ok(sesionCajaService.listarMovimientos(id,
                usuarioAutenticado.getUsuarioId(), esAdmin(usuarioAutenticado)));
    }

    private boolean esAdmin(Usuario usuario) {
        return usuario.getRol() != null && "Administrador".equalsIgnoreCase(usuario.getRol().getNombre());
    }
}
