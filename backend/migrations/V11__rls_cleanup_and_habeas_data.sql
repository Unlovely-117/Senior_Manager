-- Sprint 5 (actualización): Limpieza de políticas RLS sin rol CUIDADOR y campos de Habeas Data (Ley 1581 de 2012).

ALTER TABLE pacientes
    ADD COLUMN IF NOT EXISTS autorizacion_datos BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS fecha_autorizacion_datos TIMESTAMPTZ;

-- Actualizar políticas RLS para reflejar únicamente los roles activos: ADMINISTRADOR y PROFESIONAL asignado.
DROP POLICY IF EXISTS senior_manage_rls_pacientes ON pacientes;
CREATE POLICY senior_manage_rls_pacientes ON pacientes
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR')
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
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR')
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

DROP POLICY IF EXISTS senior_manage_rls_planes ON planes_ejercicios;
CREATE POLICY senior_manage_rls_planes ON planes_ejercicios
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR')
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
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR')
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

DROP POLICY IF EXISTS senior_manage_rls_bitacora ON bitacora_cuidados;
CREATE POLICY senior_manage_rls_bitacora ON bitacora_cuidados
    USING (
        coalesce(current_setting('app.user_role', true), '') IN ('', 'ADMINISTRADOR')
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
