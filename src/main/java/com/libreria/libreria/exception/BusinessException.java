package com.libreria.libreria.exception;

/**
 * Error de regla de negocio. Se responde como 400 con el mensaje tal cual,
 * para que el usuario vea por qué no se pudo completar la operación.
 */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
