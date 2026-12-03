package com.libreria.libreria.service;

import com.libreria.libreria.dto.AperturaCajaDTO;
import com.libreria.libreria.dto.CierreCajaDTO;
import com.libreria.libreria.dto.MovimientoCajaDTO;
import com.libreria.libreria.dto.SesionCajaDTO;
import java.util.List;

public interface SesionCajaService {
    SesionCajaDTO obtenerSesionActiva(Integer usuarioId);

    SesionCajaDTO abrirSesion(AperturaCajaDTO dto);

    SesionCajaDTO cerrarSesion(Integer sesionId, CierreCajaDTO dto, boolean esAdmin);

    List<SesionCajaDTO> listarHistorialSesiones(Integer usuarioId, boolean esAdmin);

    MovimientoCajaDTO registrarMovimiento(Integer sesionId, MovimientoCajaDTO dto, Integer usuarioId, boolean esAdmin);

    List<MovimientoCajaDTO> listarMovimientos(Integer sesionId, Integer usuarioId, boolean esAdmin);
}
