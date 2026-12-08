package com.libreria.libreria.repository;

import com.libreria.libreria.model.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClienteRepository extends JpaRepository<Cliente, Integer> {
    java.util.Optional<Cliente> findFirstByNombreCompletoIgnoreCaseOrderByClienteIdAsc(String nombreCompleto);
}
