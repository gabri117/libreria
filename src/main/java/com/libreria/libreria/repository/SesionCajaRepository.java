package com.libreria.libreria.repository;

import com.libreria.libreria.model.SesionCaja;
import com.libreria.libreria.model.enums.EstadoSesion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SesionCajaRepository extends JpaRepository<SesionCaja, Integer> {
    Optional<SesionCaja> findByUsuarioApertura_UsuarioIdAndEstado(Integer usuarioId, EstadoSesion estado);

    Optional<SesionCaja> findTopByUsuarioApertura_UsuarioIdOrderByFechaAperturaDesc(Integer usuarioId);

    List<SesionCaja> findAllByOrderByFechaAperturaDesc();

    /**
     * Bloquea la caja mientras se valida y registra un movimiento o se cierra,
     * para que dos operaciones simultáneas no pasen la misma validación de saldo.
     */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("SELECT s FROM SesionCaja s WHERE s.sesionId = :id")
    Optional<SesionCaja> findByIdForUpdate(@org.springframework.data.repository.query.Param("id") Integer id);

    List<SesionCaja> findByUsuarioApertura_UsuarioIdOrderByFechaAperturaDesc(Integer usuarioId);
}
