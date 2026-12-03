-- Monto cobrado en efectivo por venta (necesario para cuadrar la caja con pagos Mixtos).
ALTER TABLE Ventas ADD COLUMN IF NOT EXISTS monto_efectivo DECIMAL(10, 2) NULL;

-- Backfill: ventas históricas en efectivo cuentan completas; tarjeta cuenta 0.
-- Las Mixtas anteriores no guardaron el desglose: se dejan en 0 (mismo criterio que tenía el cierre).
UPDATE Ventas
SET monto_efectivo = CASE WHEN metodo_pago = 'Efectivo' THEN monto_total ELSE 0 END
WHERE monto_efectivo IS NULL;

-- Garantiza que exista el cliente genérico "Consumidor Final" (NIT CF).
INSERT INTO Clientes (nombre_completo, nit, nivel_precio_asignado)
SELECT 'Consumidor Final', 'CF', 'Publico'
WHERE NOT EXISTS (SELECT 1 FROM Clientes WHERE LOWER(nombre_completo) = 'consumidor final');
