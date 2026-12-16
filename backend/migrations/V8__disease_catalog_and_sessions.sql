-- Sprint 4: Rol CUIDADOR, Catálogo de Enfermedades y Sesiones Clínicas con Métricas.
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_rol_check;
ALTER TABLE usuarios ADD CONSTRAINT usuarios_rol_check
    CHECK (rol IN ('ADMINISTRADOR', 'PROFESIONAL', 'CUIDADOR'));

ALTER TABLE permisos_rol DROP CONSTRAINT IF EXISTS permisos_rol_rol_check;
ALTER TABLE permisos_rol ADD CONSTRAINT permisos_rol_rol_check
    CHECK (rol IN ('ADMINISTRADOR', 'PROFESIONAL', 'CUIDADOR'));

CREATE TABLE IF NOT EXISTS catalogo_enfermedades (
    id TEXT PRIMARY KEY CHECK (length(trim(id)) > 0),
    nombre TEXT NOT NULL CHECK (length(trim(nombre)) BETWEEN 3 AND 120),
    categoria TEXT NOT NULL CHECK (length(trim(categoria)) BETWEEN 3 AND 60),
    descripcion TEXT NOT NULL CHECK (length(trim(descripcion)) BETWEEN 5 AND 500),
    restricciones_sugeridas TEXT[] NOT NULL DEFAULT '{}',
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO catalogo_enfermedades (id, nombre, categoria, descripcion, restricciones_sugeridas) VALUES
('hipertension-arterial', 'Hipertensión arterial', 'Cardiovascular', 'Elevación sostenida de la presión arterial sistólica o diastólica.', '{"hipertension no controlada","hipertension"}'),
('osteoporosis', 'Osteoporosis', 'Osteomuscular', 'Disminución de la densidad mineral ósea con riesgo de fractura.', '{"osteoporosis","osteoporosis severa","fractura vertebral"}'),
('vertigo-posicional', 'Vértigo posicional', 'Neurológica', 'Sensación de giro o inestabilidad ante cambios de postura.', '{"vertigo","mareo","riesgo de caídas"}'),
('artrosis-cadera-rodilla', 'Artrosis de cadera o rodilla', 'Osteomuscular', 'Desgaste articular crónico con rigidez o dolor al movimiento.', '{"dolor agudo de rodilla","dolor agudo de cadera"}'),
('diabetes-mellitus-2', 'Diabetes mellitus tipo 2', 'Metabólica', 'Alteración metabólica glucémica que requiere control de esfuerzo y neuropatía.', '{"neuropatia periferica"}'),
('epoc', 'EPOC', 'Respiratoria', 'Enfermedad pulmonar obstructiva crónica con limitación ventilatoria.', '{"disnea en reposo"}'),
('insuficiencia-cardiaca', 'Insuficiencia cardíaca', 'Cardiovascular', 'Capacidad reducida de bombeo cardíaco ante esfuerzos.', '{"insuficiencia cardiaca","angina"}'),
('hipotension-ortostatica', 'Hipotensión ortostática', 'Cardiovascular', 'Descenso brusco de presión al ponerse de pie.', '{"hipotension ortostatica","mareo","riesgo de caídas"}'),
('riesgo-de-caidas', 'Síndrome de riesgo de caídas', 'Funcional', 'Inestabilidad postural o antecedentes recientes de caídas.', '{"riesgo de caídas","riesgo de caídas alto"}'),
('lumbalgia-hernia-discal', 'Dolor lumbar / Hernia discal', 'Osteomuscular', 'Compromiso lumbar que limita flexión y rotación de tronco.', '{"dolor lumbar agudo","hernia discal aguda"}'),
('glaucoma', 'Glaucoma', 'Oftalmológica', 'Aumento de presión intraocular sensible a maniobras de esfuerzo.', '{"glaucoma"}'),
('fractura-reciente', 'Fractura ósea reciente', 'Osteomuscular', 'Consolidación ósea en curso que exige restricción de carga.', '{"fractura reciente","fractura reciente de cadera","fractura reciente de pierna"}')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS sesiones_clinicas (
    id UUID PRIMARY KEY,
    paciente_id UUID NOT NULL REFERENCES pacientes(id) ON DELETE RESTRICT,
    profesional_id UUID NOT NULL REFERENCES profesionales(id) ON DELETE RESTRICT,
    cita_id UUID NULL REFERENCES citas(id) ON DELETE SET NULL,
    plan_ejercicio_id UUID NULL REFERENCES planes_ejercicios(id) ON DELETE SET NULL,
    fecha_programada TIMESTAMPTZ NOT NULL,
    fecha_realizacion TIMESTAMPTZ NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'PROGRAMADA'
        CHECK (estado IN ('PROGRAMADA', 'EN_PROGRESO', 'REALIZADA', 'CANCELADA')),
    observaciones TEXT NOT NULL DEFAULT '',
    registrado_por UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS sesiones_clinicas_paciente_idx ON sesiones_clinicas (paciente_id, fecha_programada DESC);
CREATE INDEX IF NOT EXISTS sesiones_clinicas_prof_idx ON sesiones_clinicas (profesional_id, fecha_programada DESC);

CREATE TABLE IF NOT EXISTS metricas_sesion (
    id UUID PRIMARY KEY,
    sesion_id UUID NOT NULL UNIQUE REFERENCES sesiones_clinicas(id) ON DELETE CASCADE,
    dolor_escala SMALLINT NOT NULL CHECK (dolor_escala BETWEEN 0 AND 10),
    esfuerzo_rpe SMALLINT NOT NULL CHECK (esfuerzo_rpe BETWEEN 1 AND 10),
    movilidad_puntaje SMALLINT NOT NULL CHECK (movilidad_puntaje BETWEEN 1 AND 5),
    duracion_real_minutos SMALLINT NOT NULL CHECK (duracion_real_minutos BETWEEN 1 AND 240),
    cumplimiento_porcentaje SMALLINT NOT NULL CHECK (cumplimiento_porcentaje BETWEEN 0 AND 100),
    notas TEXT NOT NULL DEFAULT '',
    registrado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
