package com.libreria.libreria.dto;

import com.libreria.libreria.model.enums.TipoMovimientoCaja;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MovimientoCajaDTO {
    private Integer movimientoId;
    private Integer sesionId;
    private Integer usuarioId;
    private String usuarioNombre;

    @NotNull(message = "Indica el tipo de movimiento")
    private TipoMovimientoCaja tipo;

    @NotNull(message = "Indica el monto")
    @DecimalMin(value = "0.01", message = "El monto debe ser mayor a 0")
    private BigDecimal monto;

    @NotBlank(message = "Indica el motivo")
    @Size(max = 200, message = "El motivo no puede exceder 200 caracteres")
    private String motivo;

    private LocalDateTime fecha;
}
