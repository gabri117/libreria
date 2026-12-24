-- =====================================================
-- V4: Convertir ENUMs nativos de PostgreSQL a VARCHAR + CHECK
-- =====================================================
-- Hibernate 7 (@Enumerated(EnumType.STRING)) envía parámetros como
-- character varying. Convertir los 4 ENUMs heredados de V1__init.sql
-- a VARCHAR(50) con restricciones CHECK mantiene la misma integridad
-- en BD y evita el error "operator does not exist: <enum> = character varying".
-- Migración idempotente: segura tanto en BDs creadas desde V1 como en
-- BDs inicializadas por Hibernate ddl-auto=update.

DO $$
BEGIN
    -- 1. sesiones_caja.estado
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'sesiones_caja'
          AND column_name = 'estado' AND data_type = 'USER-DEFINED'
    ) THEN
        ALTER TABLE sesiones_caja ALTER COLUMN estado DROP DEFAULT;
        ALTER TABLE sesiones_caja ALTER COLUMN estado TYPE VARCHAR(50) USING estado::text;
        ALTER TABLE sesiones_caja ALTER COLUMN estado SET DEFAULT 'Abierta';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_sesiones_caja_estado'
    ) THEN
        ALTER TABLE sesiones_caja
            ADD CONSTRAINT chk_sesiones_caja_estado CHECK (estado IN ('Abierta', 'Cerrada'));
    END IF;

    -- 2. ventas.metodo_pago
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'ventas'
          AND column_name = 'metodo_pago' AND data_type = 'USER-DEFINED'
    ) THEN
        ALTER TABLE ventas ALTER COLUMN metodo_pago DROP DEFAULT;
        ALTER TABLE ventas ALTER COLUMN metodo_pago TYPE VARCHAR(50) USING metodo_pago::text;
        ALTER TABLE ventas ALTER COLUMN metodo_pago SET DEFAULT 'Efectivo';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_ventas_metodo_pago'
    ) THEN
        ALTER TABLE ventas
            ADD CONSTRAINT chk_ventas_metodo_pago CHECK (metodo_pago IN ('Efectivo', 'Tarjeta', 'Mixto'));
    END IF;

    -- 3. ventas.estado
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'ventas'
          AND column_name = 'estado' AND data_type = 'USER-DEFINED'
    ) THEN
        ALTER TABLE ventas ALTER COLUMN estado DROP DEFAULT;
        ALTER TABLE ventas ALTER COLUMN estado TYPE VARCHAR(50) USING estado::text;
        ALTER TABLE ventas ALTER COLUMN estado SET DEFAULT 'Completada';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_ventas_estado'
    ) THEN
        ALTER TABLE ventas
            ADD CONSTRAINT chk_ventas_estado CHECK (estado IN ('Completada', 'Anulada'));
    END IF;

    -- 4. clientes.nivel_precio_asignado
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes'
          AND column_name = 'nivel_precio_asignado' AND data_type = 'USER-DEFINED'
    ) THEN
        ALTER TABLE clientes ALTER COLUMN nivel_precio_asignado DROP DEFAULT;
        ALTER TABLE clientes ALTER COLUMN nivel_precio_asignado TYPE VARCHAR(50) USING nivel_precio_asignado::text;
        ALTER TABLE clientes ALTER COLUMN nivel_precio_asignado SET DEFAULT 'Publico';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_clientes_nivel_precio'
    ) THEN
        ALTER TABLE clientes
            ADD CONSTRAINT chk_clientes_nivel_precio CHECK (nivel_precio_asignado IN ('Publico', 'Mayorista', 'Costo'));
    END IF;
END $$;

DROP TYPE IF EXISTS estado_sesion_enum, metodo_pago_enum, estado_venta_enum, nivel_precio_enum;
