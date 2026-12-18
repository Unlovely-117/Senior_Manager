import React, { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
    completeClinicalSession,
    createClinicalSession,
    listAppointments,
    listClinicalSessions,
    listExercisePlans,
    listMyPermissions,
    listPatients,
    listProfessionals,
} from '../../application/managementService';
import type { Patient, Professional, RolePermission } from '../../domain/models/management';
import { sanitizeDigits, validateIntRange, validateTextBounds } from '../../domain/models/validation';
import type { ClinicalRecord, ClinicalSession, ExercisePlan } from '../../infrastructure/managementApi';
import { CollapsibleCard } from '../components/CollapsibleCard';
import { SearchableSelect } from '../components/SearchableSelect';

const formatDateTime = (value: string | null): string => {
    if (!value) return '—';
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
};

const minDateTimeLocal = (): string => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T07:00`;
};

const maxDateTimeLocal = (): string => {
    const limit = new Date();
    limit.setMonth(limit.getMonth() + 4);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${limit.getFullYear()}-${pad(limit.getMonth() + 1)}-${pad(limit.getDate())}T20:00`;
};

export const SessionsPage: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
    const [sessions, setSessions] = useState<ClinicalSession[]>([]);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [appointments, setAppointments] = useState<ClinicalRecord[]>([]);
    const [plans, setPlans] = useState<ExercisePlan[]>([]);
    const [permissions, setPermissions] = useState<RolePermission[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const [patientSearch, setPatientSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'PROGRAMADA' | 'COMPLETADA'>('ALL');
    const [patientId, setPatientId] = useState('');
    const [professionalId, setProfessionalId] = useState('');
    const [appointmentId, setAppointmentId] = useState('');
    const [planId, setPlanId] = useState('');
    const [scheduledDate, setScheduledDate] = useState(minDateTimeLocal());
    const [observations, setObservations] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [completingId, setCompletingId] = useState<string | null>(null);
    const [completeObservations, setCompleteObservations] = useState('');
    const [painScale, setPainScale] = useState('2');
    const [effortRpe, setEffortRpe] = useState('4');
    const [mobilityScore, setMobilityScore] = useState('4');
    const [actualDurationMinutes, setActualDurationMinutes] = useState('45');
    const [compliancePercent, setCompliancePercent] = useState('100');
    const [metricsNotes, setMetricsNotes] = useState('');

    const canCreate = isAdmin || permissions.some((p) => p.module === 'SESIONES' && p.operation === 'CREATE' && p.allowed);
    const canUpdate = isAdmin || permissions.some((p) => p.module === 'SESIONES' && p.operation === 'UPDATE' && p.allowed);

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const [sess, pts, profs, appts, pls, perms] = await Promise.all([
                listClinicalSessions(),
                listPatients().catch(() => [] as Patient[]),
                isAdmin ? listProfessionals().catch(() => [] as Professional[]) : Promise.resolve([] as Professional[]),
                listAppointments().catch(() => [] as ClinicalRecord[]),
                listExercisePlans().catch(() => [] as ExercisePlan[]),
                isAdmin ? Promise.resolve([] as RolePermission[]) : listMyPermissions().catch(() => [] as RolePermission[]),
            ]);
            setSessions(sess);
            setPatients(pts.filter((p) => p.active));
            setProfessionals(profs.filter((p) => p.active && p.hasProfile && p.id));
            setAppointments(appts);
            setPlans(pls.filter((p) => p.active));
            setPermissions(perms);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudieron cargar las sesiones clínicas.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadData();
    }, [isAdmin]);

    const filteredSessions = useMemo(() => {
        const term = patientSearch.trim().toLowerCase();
        return sessions.filter((s) => {
            if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
            if (!term) return true;
            return s.patientName.toLowerCase().includes(term) || s.professionalName.toLowerCase().includes(term);
        });
    }, [sessions, patientSearch, statusFilter]);

    const handleCreate = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setNotice('');
        if (!patientId) {
            setError('Selecciona un adulto mayor.');
            return;
        }
        if (isAdmin && !professionalId) {
            setError('Selecciona un profesional asignado.');
            return;
        }
        if (!scheduledDate) {
            setError('Indica la fecha y hora programada.');
            return;
        }
        const parsed = new Date(scheduledDate);
        const maxFuture = new Date();
        maxFuture.setMonth(maxFuture.getMonth() + 4);
        if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > maxFuture.getTime()) {
            setError('Las sesiones clínicas solo se pueden programar hasta con 4 meses de anticipación.');
            return;
        }
        const obsErr = validateTextBounds(observations, 'Las observaciones iniciales', 3, 1000);
        if (obsErr) {
            setError(obsErr);
            return;
        }
        setSubmitting(true);
        try {
            const res = await createClinicalSession({
                patientId,
                professionalId: isAdmin ? professionalId : undefined,
                appointmentId: appointmentId || undefined,
                planId: planId || undefined,
                scheduledDate,
                observations: observations.trim(),
            });
            setNotice(res.message ?? 'Sesión clínica actualizada.');
            setObservations('');
            setAppointmentId('');
            setPlanId('');
            await loadData();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo programar la sesión.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleComplete = async (event: FormEvent, id: string) => {
        event.preventDefault();
        setError('');
        setNotice('');
        const checks = [
            validateTextBounds(completeObservations, 'Las observaciones de realización', 3, 1000),
            validateIntRange(painScale, 'Escala de dolor (0–10)', 0, 10),
            validateIntRange(effortRpe, 'Esfuerzo percibido RPE (1–10)', 1, 10),
            validateIntRange(mobilityScore, 'Movilidad observada (1–5)', 1, 5),
            validateIntRange(actualDurationMinutes, 'Duración real (min)', 1, 240),
            validateIntRange(compliancePercent, 'Cumplimiento (%)', 0, 100),
        ];
        const firstErr = checks.find(Boolean);
        if (firstErr) {
            setError(firstErr);
            return;
        }
        setSubmitting(true);
        try {
            const res = await completeClinicalSession(id, {
                observations: completeObservations.trim(),
                painScale,
                effortRpe,
                mobilityScore,
                actualDurationMinutes,
                compliancePercent,
                metricsNotes: metricsNotes.trim(),
            });
            setNotice(res.message ?? 'Sesión clínica actualizada.');
            setCompletingId(null);
            setCompleteObservations('');
            setMetricsNotes('');
            await loadData();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo registrar la realización de la sesión.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6 p-5 sm:p-8">
            <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#0d7377]">Trazabilidad clínica</p>
                        <h3 className="text-lg font-bold text-[#102a36]">Sesiones clínicas y métricas de evolución</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <input
                            type="search"
                            value={patientSearch}
                            onChange={(e) => setPatientSearch(e.target.value)}
                            placeholder="Buscar paciente o profesional…"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:w-64"
                        />
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'PROGRAMADA' | 'COMPLETADA')}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium"
                        >
                            <option value="ALL">Todas las sesiones</option>
                            <option value="PROGRAMADA">Programadas</option>
                            <option value="COMPLETADA">Completadas</option>
                        </select>
                    </div>
                </div>
                {notice && <p role="status" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
                {error && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            </div>

            {canCreate && (
                <CollapsibleCard
                    title="Programar nueva sesión clínica"
                    subtitle="Horario permitido: 07:00 a 20:00 (máximo 4 meses en el futuro). Campos con * son obligatorios."
                    defaultOpen={false}
                >
                <form onSubmit={handleCreate}>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <SearchableSelect
                            label="Adulto mayor *"
                            value={patientId}
                            options={patients.map((p) => ({
                                value: p.id,
                                label: `${p.fullName} · ${p.document}`,
                                searchText: `${p.fullName} ${p.document}`,
                            }))}
                            placeholder="Selecciona paciente…"
                            searchPlaceholder="Escribe nombre o documento del paciente…"
                            required
                            onChange={setPatientId}
                        />
                        {isAdmin && (
                            <SearchableSelect
                                label="Profesional *"
                                value={professionalId}
                                options={professionals.map((pr) => ({
                                    value: pr.id ?? '',
                                    label: `${pr.name} · ${pr.specialty || 'Sin especialidad'}`,
                                    searchText: `${pr.name} ${pr.specialty ?? ''}`,
                                }))}
                                placeholder="Selecciona profesional…"
                                searchPlaceholder="Escribe nombre o especialidad…"
                                required
                                onChange={setProfessionalId}
                            />
                        )}
                        <label className="space-y-1 text-xs font-semibold text-slate-700">
                            Fecha y hora programada *
                            <input
                                type="datetime-local"
                                value={scheduledDate}
                                min={minDateTimeLocal()}
                                max={maxDateTimeLocal()}
                                onChange={(e) => setScheduledDate(e.target.value)}
                                required
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal"
                            />
                        </label>
                        <label className="space-y-1 text-xs font-semibold text-slate-700">
                            Cita vinculada (opcional)
                            <select value={appointmentId} onChange={(e) => setAppointmentId(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal">
                                <option value="">Sin cita asociada</option>
                                {appointments.filter((a) => !patientId || a.patientId === patientId).map((a) => (
                                    <option key={a.id} value={a.id}>{a.patientName} · {formatDateTime(a.date)}</option>
                                ))}
                            </select>
                        </label>
                        <label className="space-y-1 text-xs font-semibold text-slate-700">
                            Plan de ejercicio (opcional)
                            <select value={planId} onChange={(e) => setPlanId(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal">
                                <option value="">Sin plan asociado</option>
                                {plans.filter((pl) => !patientId || pl.patientId === patientId).map((pl) => (
                                    <option key={pl.id} value={pl.id}>{pl.exerciseName} · {pl.frequency}</option>
                                ))}
                            </select>
                        </label>
                        <label className="space-y-1 text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
                            Objetivo / observaciones iniciales (3–1000 caracteres) *
                            <textarea
                                value={observations}
                                onChange={(e) => setObservations(e.target.value.slice(0, 1000))}
                                rows={2}
                                minLength={3}
                                maxLength={1000}
                                required
                                placeholder="Objetivos de la sesión, enfoque funcional o indicaciones previas…"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal"
                            />
                        </label>
                    </div>
                    <div className="mt-4 flex justify-end">
                        <button type="submit" disabled={submitting} className="rounded-xl bg-[#0d7377] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60">
                            {submitting ? 'Guardando…' : 'Programar sesión'}
                        </button>
                    </div>
                </form>
                </CollapsibleCard>
            )}

            <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                <h4 className="text-sm font-bold text-[#102a36]">Historial y sesiones programadas ({filteredSessions.length})</h4>
                {loading ? (
                    <p className="mt-3 text-sm text-slate-500">Cargando sesiones…</p>
                ) : filteredSessions.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">No hay sesiones registradas con este filtro.</p>
                ) : (
                    <div className="mt-3 space-y-3">
                        {filteredSessions.map((sess) => (
                            <article key={sess.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-bold text-[#102a36]">{sess.patientName}</p>
                                        <p className="text-xs text-slate-500">
                                            Profesional: {sess.professionalName} · Programada: {formatDateTime(sess.scheduledDate)}
                                            {sess.completedDate ? ` · Realizada: ${formatDateTime(sess.completedDate)}` : ''}
                                        </p>
                                    </div>
                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                                        sess.status === 'COMPLETADA'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-800'
                                    }`}>
                                        {sess.status}
                                    </span>
                                </div>
                                <p className="mt-2 text-sm text-slate-700">{sess.observations}</p>

                                {sess.metrics && (
                                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-teal-100 bg-white p-3 text-xs sm:grid-cols-3 lg:grid-cols-5">
                                        <div><span className="text-slate-500">Dolor:</span> <strong>{sess.metrics.painScale}/10</strong></div>
                                        <div><span className="text-slate-500">RPE:</span> <strong>{sess.metrics.effortRpe}/10</strong></div>
                                        <div><span className="text-slate-500">Movilidad:</span> <strong>{sess.metrics.mobilityScore}/5</strong></div>
                                        <div><span className="text-slate-500">Duración:</span> <strong>{sess.metrics.actualDurationMinutes} min</strong></div>
                                        <div><span className="text-slate-500">Cumplimiento:</span> <strong>{sess.metrics.compliancePercent}%</strong></div>
                                        {sess.metrics.notes && (
                                            <p className="col-span-full text-slate-600">Notas métricas: {sess.metrics.notes}</p>
                                        )}
                                    </div>
                                )}

                                {canUpdate && sess.status === 'PROGRAMADA' && (
                                    <div className="mt-3">
                                        {completingId === sess.id ? (
                                            <form onSubmit={(e) => void handleComplete(e, sess.id)} className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
                                                <p className="text-xs font-bold text-[#0d7377]">Registrar realización y métricas</p>
                                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                                                    <label className="text-xs font-semibold text-slate-700">
                                                        Dolor (0–10) *
                                                        <input type="text" inputMode="numeric" value={painScale} onChange={(e) => setPainScale(sanitizeDigits(e.target.value, 2))} required className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-normal" />
                                                    </label>
                                                    <label className="text-xs font-semibold text-slate-700">
                                                        Esfuerzo RPE (1–10) *
                                                        <input type="text" inputMode="numeric" value={effortRpe} onChange={(e) => setEffortRpe(sanitizeDigits(e.target.value, 2))} required className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-normal" />
                                                    </label>
                                                    <label className="text-xs font-semibold text-slate-700">
                                                        Movilidad (1–5) *
                                                        <input type="text" inputMode="numeric" value={mobilityScore} onChange={(e) => setMobilityScore(sanitizeDigits(e.target.value, 1))} required className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-normal" />
                                                    </label>
                                                    <label className="text-xs font-semibold text-slate-700">
                                                        Duración min (1–240) *
                                                        <input type="text" inputMode="numeric" value={actualDurationMinutes} onChange={(e) => setActualDurationMinutes(sanitizeDigits(e.target.value, 3))} required className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-normal" />
                                                    </label>
                                                    <label className="text-xs font-semibold text-slate-700">
                                                        Cumplimiento % (0–100) *
                                                        <input type="text" inputMode="numeric" value={compliancePercent} onChange={(e) => setCompliancePercent(sanitizeDigits(e.target.value, 3))} required className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-normal" />
                                                    </label>
                                                </div>
                                                <label className="block text-xs font-semibold text-slate-700">
                                                    Observaciones de realización (3–1000 caracteres) *
                                                    <textarea value={completeObservations} onChange={(e) => setCompleteObservations(e.target.value.slice(0, 1000))} rows={2} required className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-normal" />
                                                </label>
                                                <label className="block text-xs font-semibold text-slate-700">
                                                    Notas de métricas (opcional, máx. 500)
                                                    <input type="text" value={metricsNotes} onChange={(e) => setMetricsNotes(e.target.value.slice(0, 500))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-normal" />
                                                </label>
                                                <div className="flex gap-2">
                                                    <button type="submit" disabled={submitting} className="rounded-xl bg-[#0d7377] px-4 py-2 text-xs font-semibold text-white">Guardar realización</button>
                                                    <button type="button" onClick={() => setCompletingId(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Cancelar</button>
                                                </div>
                                            </form>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setCompletingId(sess.id);
                                                    setCompleteObservations(sess.observations);
                                                }}
                                                className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-[#0d7377] transition hover:bg-teal-100"
                                            >
                                                Registrar realización y métricas
                                            </button>
                                        )}
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};
