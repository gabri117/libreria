package com.libreria.libreria.model.enums;

/** Movimiento de efectivo en caja. Ingreso suma al efectivo esperado; Retiro y Gasto lo restan. */
public enum TipoMovimientoCaja {
    Ingreso,
    Retiro,
    Gasto;

    public boolean esSalida() {
        return this != Ingreso;
    }
}
