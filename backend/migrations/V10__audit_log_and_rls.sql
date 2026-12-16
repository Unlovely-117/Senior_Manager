-- Sprint 5: Trazabilidad de Auditoría y Políticas RLS para aislamiento de expedientes.
CREATE TABLE IF NOT EXISTS auditoria_eventos (
    id UUID PRIMARY KEY,
    actor_correo TEXT NOT NULL,
    actor_rol TEXT NOT NULL,
    accion TEXT NOT NULL,
    entidad TEXT NOT NULL,
    entidad_id TEXT NOT NULL DEFAULT '',
    resumen TEXT NOT NULL DEFAULT '',
    ocurrido_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS auditoria_eventos_fecha_idx ON auditoria_eventos (ocurrido_en DESC);

ALTER TABLE pacientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE antecedentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE citas ENABLE ROW LEVEL SECURITY;
ALTER TABLE planes_ejercicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE sesiones_clinicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE signos_vitales ENABLE ROW LEVEL SECURITY;
ALTER TABLE seguimientos_medicamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE bitacora_cuidados ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS senior_manage_rls_pacientes ON pacientes;
CREATE POLICY senior_manage_rls_pacientes ON pacientes
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR', 'CUIDADOR')
        OR EXISTS (
            SELECT 1 FROM asignaciones_profesional_paciente a
            JOIN profesionales pr ON pr.id = a.profesional_id
            JOIN usuarios u ON u.id = pr.usuario_id
            WHERE a.paciente_id = pacientes.id
              AND lower(trim(u.correo)) = lower(trim(coalesce(current_setting('app.user_email', true), '')))
              AND a.estado = 'ACTIVA' AND a.fecha_fin IS NULL
        )
    )
    WITH CHECK (true);

DROP POLICY IF EXISTS senior_manage_rls_antecedentes ON antecedentes;
CREATE POLICY senior_manage_rls_antecedentes ON antecedentes
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR', 'CUIDADOR')
        OR EXISTS (
            SELECT 1 FROM asignaciones_profesional_paciente a
            JOIN profesionales pr ON pr.id = a.profesional_id
            JOIN usuarios u ON u.id = pr.usuario_id
            WHERE a.paciente_id = antecedentes.paciente_id
              AND lower(trim(u.correo)) = lower(trim(coalesce(current_setting('app.user_email', true), '')))
              AND a.estado = 'ACTIVA' AND a.fecha_fin IS NULL
        )
    )
    WITH CHECK (true);

DROP POLICY IF EXISTS senior_manage_rls_citas ON citas;
CREATE POLICY senior_manage_rls_citas ON citas
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR')
        OR EXISTS (
            SELECT 1 FROM asignaciones_profesional_paciente a
            JOIN profesionales pr ON pr.id = a.profesional_id
            JOIN usuarios u ON u.id = pr.usuario_id
            WHERE a.paciente_id = citas.paciente_id
              AND a.profesional_id = citas.profesional_id
              AND lower(trim(u.correo)) = lower(trim(coalesce(current_setting('app.user_email', true), '')))
              AND a.estado = 'ACTIVA' AND a.fecha_fin IS NULL
        )
    )
    WITH CHECK (true);

DROP POLICY IF EXISTS senior_manage_rls_planes ON planes_ejercicios;
CREATE POLICY senior_manage_rls_planes ON planes_ejercicios
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR', 'CUIDADOR')
        OR EXISTS (
            SELECT 1 FROM asignaciones_profesional_paciente a
            JOIN profesionales pr ON pr.id = a.profesional_id
            JOIN usuarios u ON u.id = pr.usuario_id
            WHERE a.paciente_id = planes_ejercicios.paciente_id
              AND lower(trim(u.correo)) = lower(trim(coalesce(current_setting('app.user_email', true), '')))
              AND a.estado = 'ACTIVA' AND a.fecha_fin IS NULL
        )
    )
    WITH CHECK (true);

DROP POLICY IF EXISTS senior_manage_rls_sesiones ON sesiones_clinicas;
CREATE POLICY senior_manage_rls_sesiones ON sesiones_clinicas
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR')
        OR EXISTS (
            SELECT 1 FROM asignaciones_profesional_paciente a
            JOIN profesionales pr ON pr.id = a.profesional_id
            JOIN usuarios u ON u.id = pr.usuario_id
            WHERE a.paciente_id = sesiones_clinicas.paciente_id
              AND lower(trim(u.correo)) = lower(trim(coalesce(current_setting('app.user_email', true), '')))
              AND a.estado = 'ACTIVA' AND a.fecha_fin IS NULL
        )
    )
    WITH CHECK (true);

DROP POLICY IF EXISTS senior_manage_rls_signos ON signos_vitales;
CREATE POLICY senior_manage_rls_signos ON signos_vitales
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR', 'CUIDADOR')
        OR EXISTS (
            SELECT 1 FROM asignaciones_profesional_paciente a
            JOIN profesionales pr ON pr.id = a.profesional_id
            JOIN usuarios u ON u.id = pr.usuario_id
            WHERE a.paciente_id = signos_vitales.paciente_id
              AND lower(trim(u.correo)) = lower(trim(coalesce(current_setting('app.user_email', true), '')))
              AND a.estado = 'ACTIVA' AND a.fecha_fin IS NULL
        )
    )
    WITH CHECK (true);

DROP POLICY IF EXISTS senior_manage_rls_medicamentos ON seguimientos_medicamentos;
CREATE POLICY senior_manage_rls_medicamentos ON seguimientos_medicamentos
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR', 'CUIDADOR')
        OR EXISTS (
            SELECT 1 FROM asignaciones_profesional_paciente a
            JOIN profesionales pr ON pr.id = a.profesional_id
            JOIN usuarios u ON u.id = pr.usuario_id
            WHERE a.paciente_id = seguimientos_medicamentos.paciente_id
              AND lower(trim(u.correo)) = lower(trim(coalesce(current_setting('app.user_email', true), '')))
              AND a.estado = 'ACTIVA' AND a.fecha_fin IS NULL
        )
    )
    WITH CHECK (true);

DROP POLICY IF EXISTS senior_manage_rls_bitacora ON bitacora_cuidados;
CREATE POLICY senior_manage_rls_bitacora ON bitacora_cuidados
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR', 'CUIDADOR')
        OR EXISTS (
            SELECT 1 FROM asignaciones_profesional_paciente a
            JOIN profesionales pr ON pr.id = a.profesional_id
            JOIN usuarios u ON u.id = pr.usuario_id
            WHERE a.paciente_id = bitacora_cuidados.paciente_id
              AND lower(trim(u.correo)) = lower(trim(coalesce(current_setting('app.user_email', true), '')))
              AND a.estado = 'ACTIVA' AND a.fecha_fin IS NULL
        )
    )
    WITH CHECK (true);
