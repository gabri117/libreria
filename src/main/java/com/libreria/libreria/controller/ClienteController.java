package com.libreria.libreria.controller;

import com.libreria.libreria.dto.ClienteDTO;
import com.libreria.libreria.exception.BusinessException;
import com.libreria.libreria.model.Usuario;
import com.libreria.libreria.model.enums.NivelPrecio;
import com.libreria.libreria.service.ClienteService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {

    private static final String MSG_NIVEL_SOLO_ADMIN =
            "Solo un administrador puede asignar o cambiar el nivel de precio (Mayorista o Costo) de un cliente.";

    private final ClienteService clienteService;

    @Autowired
    public ClienteController(ClienteService clienteService) {
        this.clienteService = clienteService;
    }

    @GetMapping
    public ResponseEntity<List<ClienteDTO>> getAllClientes() {
        return ResponseEntity.ok(clienteService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClienteDTO> getClienteById(@PathVariable Integer id) {
        return clienteService.findById(id)
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado ID: " + id));
    }

    @PostMapping
    public ResponseEntity<ClienteDTO> createCliente(@Valid @RequestBody ClienteDTO clienteDTO,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        // Un vendedor puede registrar clientes, pero solo con tarifa Pública.
        if (!esAdmin(usuarioAutenticado) && clienteDTO.getNivelPrecioAsignado() != NivelPrecio.Publico) {
            throw new BusinessException(MSG_NIVEL_SOLO_ADMIN);
        }
        return new ResponseEntity<>(clienteService.save(clienteDTO), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClienteDTO> updateCliente(@PathVariable Integer id,
            @Valid @RequestBody ClienteDTO clienteDTO,
            @AuthenticationPrincipal Usuario usuarioAutenticado) {
        // Un vendedor puede corregir datos de contacto, pero no cambiar la tarifa del cliente.
        if (!esAdmin(usuarioAutenticado)) {
            NivelPrecio nivelActual = clienteService.findById(id)
                    .map(ClienteDTO::getNivelPrecioAsignado)
                    .orElseThrow(() -> new RuntimeException("Cliente no encontrado ID: " + id));
            if (clienteDTO.getNivelPrecioAsignado() != nivelActual) {
                throw new BusinessException(MSG_NIVEL_SOLO_ADMIN);
            }
        }
        return ResponseEntity.ok(clienteService.update(id, clienteDTO));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<Void> deleteCliente(@PathVariable Integer id) {
        clienteService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private boolean esAdmin(Usuario usuario) {
        return usuario != null && usuario.getRol() != null
                && "Administrador".equalsIgnoreCase(usuario.getRol().getNombre());
    }
}
