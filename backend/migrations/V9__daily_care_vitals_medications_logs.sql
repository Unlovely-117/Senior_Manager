-- Sprint 4: Cuidado Diario (Signos Vitales, Medicamentos y Bitácora de Turnos).
CREATE TABLE IF NOT EXISTS signos_vitales (
    id UUID PRIMARY KEY,
    paciente_id UUID NOT NULL REFERENCES pacientes(id) ON DELETE RESTRICT,
    presion_sistolica SMALLINT NOT NULL CHECK (presion_sistolica BETWEEN 60 AND 260),
    presion_diastolica SMALLINT NOT NULL CHECK (presion_diastolica BETWEEN 40 AND 160),
    frecuencia_cardiaca SMALLINT NOT NULL CHECK (frecuencia_cardiaca BETWEEN 30 AND 220),
    temperatura_c NUMERIC(4,1) NOT NULL CHECK (temperatura_c BETWEEN 34.0 AND 42.5),
    saturacion_o2 SMALLINT NOT NULL CHECK (saturacion_o2 BETWEEN 50 AND 100),
    frecuencia_respiratoria SMALLINT NOT NULL CHECK (frecuencia_respiratoria BETWEEN 8 AND 45),
    observaciones TEXT NOT NULL DEFAULT '',
    registrado_por UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    registrado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (presion_diastolica < presion_sistolica)
);
CREATE INDEX IF NOT EXISTS signos_vitales_paciente_idx ON signos_vitales (paciente_id, registrado_en DESC);

ALTER TABLE seguimientos_medicamentos
    ADD COLUMN IF NOT EXISTS dosis TEXT NULL,
    ADD COLUMN IF NOT EXISTS via TEXT NULL,
    ADD COLUMN IF NOT EXISTS hora_administracion TEXT NULL,
    ADD COLUMN IF NOT EXISTS estado VARCHAR(20) NOT NULL DEFAULT 'ADMINISTRADO'
        CHECK (estado IN ('ADMINISTRADO', 'OMITIDO', 'RECHAZADO'));

CREATE TABLE IF NOT EXISTS bitacora_cuidados (
    id UUID PRIMARY KEY,
    paciente_id UUID NOT NULL REFERENCES pacientes(id) ON DELETE RESTRICT,
    turno VARCHAR(20) NOT NULL CHECK (turno IN ('MAÑANA', 'TARDE', 'NOCHE')),
    alimentacion TEXT NOT NULL DEFAULT '',
    higiene TEXT NOT NULL DEFAULT '',
    movilidad_observada TEXT NOT NULL DEFAULT '',
    novedades TEXT NOT NULL CHECK (length(trim(novedades)) BETWEEN 5 AND 2000),
    registrado_por UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    registrado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS bitacora_cuidados_paciente_idx ON bitacora_cuidados (paciente_id, registrado_en DESC);
