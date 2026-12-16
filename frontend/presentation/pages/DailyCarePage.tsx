import React, { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
    createCareLog,
    createMedication,
    createVitalSign,
    listCareLogs,
    listMedications,
    listMyPermissions,
    listPatients,
    listVitalSigns,
} from '../../application/managementService';
import type { AccountRole, Patient, RolePermission } from '../../domain/models/management';
import {
    sanitizeDecimal,
    sanitizeDigits,
    validateDecimalRange,
    validateIntRange,
    validateTextBounds,
} from '../../domain/models/validation';
import type { CareShiftLog, MedicationRecord, VitalSignRecord } from '../../infrastructure/managementApi';

const formatDateTime = (value: string): string => {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
};

export const DailyCarePage: React.FC<{ role: AccountRole }> = ({ role }) => {
    const [tab, setTab] = useState<'signos' | 'medicamentos' | 'bitacora'>('signos');
    const [patients, setPatients] = useState<Patient[]>([]);
    const [vitals, setVitals] = useState<VitalSignRecord[]>([]);
    const [medications, setMedications] = useState<MedicationRecord[]>([]);
    const [careLogs, setCareLogs] = useState<CareShiftLog[]>([]);
    const [permissions, setPermissions] = useState<RolePermission[]>([]);
    const [search, setSearch] = useState('');
    const [selectedPatientId, setSelectedPatientId] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Vital signs
    const [systolic, setSystolic] = useState('120');
    const [diastolic, setDiastolic] = useState('78');
    const [heartRate, setHeartRate] = useState('72');
    const [temperature, setTemperature] = useState('36.5');
    const [spo2, setSpo2] = useState('97');
    const [respiratoryRate, setRespiratoryRate] = useState('16');
    const [vitalObs, setVitalObs] = useState('');

    // Medications
    const [medication, setMedication] = useState('');
    const [dose, setDose] = useState('');
    const [route, setRoute] = useState('Oral');
    const [medTime, setMedTime] = useState('08:00');
    const [medStatus, setMedStatus] = useState('ADMINISTRADO');
    const [medNotes, setMedNotes] = useState('');

    // Care log
    const [shift, setShift] = useState('MAÑANA');
    const [feeding, setFeeding] = useState('Completa');
    const [hygiene, setHygiene] = useState('Realizada sin novedad');
    const [mobility, setMobility] = useState('Deambulación asistida');
    const [logNotes, setLogNotes] = useState('');

    const canCreate = role === 'admin' || permissions.some((p) => p.module === 'CUIDADO_DIARIO' && p.operation === 'CREATE' && p.allowed);

    const loadAll = async () => {
        setLoading(true);
        setError('');
        try {
            const [pts, v, m, l, perms] = await Promise.all([
                listPatients().catch(() => [] as Patient[]),
                listVitalSigns(),
                listMedications(),
                listCareLogs(),
                role === 'admin' ? Promise.resolve([] as RolePermission[]) : listMyPermissions().catch(() => [] as RolePermission[]),
            ]);
            setPatients(pts.filter((p) => p.active));
            setVitals(v);
            setMedications(m);
            setCareLogs(l);
            setPermissions(perms);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo cargar el módulo de cuidado diario.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadAll();
    }, [role]);

    const filteredPatients = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return patients;
        return patients.filter((p) =>
            p.fullName.toLowerCase().includes(term) || p.document.toLowerCase().includes(term),
        );
    }, [patients, search]);

    const matchesSearch = (patientId: string, patientName: string) => {
        if (selectedPatientId && patientId !== selectedPatientId) return false;
        const term = search.trim().toLowerCase();
        return !term || patientName.toLowerCase().includes(term);
    };

    const handleCreateVital = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setNotice('');
        if (!selectedPatientId) {
            setError('Selecciona un adulto mayor.');
            return;
        }
        const errs = [
            validateIntRange(systolic, 'Presión sistólica', 60, 260),
            validateIntRange(diastolic, 'Presión diastólica', 40, 160),
            validateIntRange(heartRate, 'Frecuencia cardíaca', 30, 220),
            validateDecimalRange(temperature, 'Temperatura (°C)', 34.0, 42.5),
            validateIntRange(spo2, 'Saturación SpO2 (%)', 50, 100),
            validateIntRange(respiratoryRate, 'Frecuencia respiratoria', 8, 45),
        ];
        const firstErr = errs.find(Boolean);
        if (firstErr) {
            setError(firstErr);
            return;
        }
        if (Number(diastolic) >= Number(systolic)) {
            setError('La presión diastólica debe ser menor que la sistólica.');
            return;
        }
        setSubmitting(true);
        try {
            const res = await createVitalSign({
                patientId: selectedPatientId,
                systolic,
                diastolic,
                heartRate,
                temperature,
                spo2,
                respiratoryRate,
                observations: vitalObs.trim(),
            });
            setNotice(res.message ?? 'Registro de cuidado diario guardado.');
            setVitalObs('');
            await loadAll();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudieron registrar los signos vitales.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCreateMed = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setNotice('');
        if (!selectedPatientId) {
            setError('Selecciona un adulto mayor.');
            return;
        }
        const errs = [
            validateTextBounds(medication, 'El nombre del medicamento', 2, 120),
            validateTextBounds(dose, 'La dosis', 1, 80),
            validateTextBounds(route, 'La vía de administración', 2, 60),
            validateTextBounds(medTime, 'La hora', 4, 20),
        ];
        const firstErr = errs.find(Boolean);
        if (firstErr) {
            setError(firstErr);
            return;
        }
        setSubmitting(true);
        try {
            const res = await createMedication({
                patientId: selectedPatientId,
                medication: medication.trim(),
                dose: dose.trim(),
                route: route.trim(),
                time: medTime.trim(),
                status: medStatus,
                notes: medNotes.trim() || 'Sin novedades',
            });
            setNotice(res.message ?? 'Registro de cuidado diario guardado.');
            setMedication('');
            setDose('');
            setMedNotes('');
            await loadAll();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo registrar el medicamento.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCreateLog = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setNotice('');
        if (!selectedPatientId) {
            setError('Selecciona un adulto mayor.');
            return;
        }
        const logErr = validateTextBounds(logNotes, 'Las novedades de la bitácora', 5, 2000);
        if (logErr) {
            setError(logErr);
            return;
        }
        setSubmitting(true);
        try {
            const res = await createCareLog({
                patientId: selectedPatientId,
                shift,
                feeding: feeding.trim(),
                hygiene: hygiene.trim(),
                mobility: mobility.trim(),
                notes: logNotes.trim(),
            });
            setNotice(res.message ?? 'Registro de cuidado diario guardado.');
            setLogNotes('');
            await loadAll();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo registrar la bitácora.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6 p-5 sm:p-8">
            <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#0d7377]">
                            {canCreate ? 'Registro y seguimiento diario' : 'Vista clínica de solo lectura'}
                        </p>
                        <h3 className="text-lg font-bold text-[#102a36]">Signos vitales, medicamentos y bitácora de turno</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar paciente por nombre o documento…"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:w-64"
                        />
                        <select
                            value={selectedPatientId}
                            onChange={(e) => setSelectedPatientId(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:w-64"
                        >
                            <option value="">Todos los pacientes ({filteredPatients.length})</option>
                            {filteredPatients.map((p) => (
                                <option key={p.id} value={p.id}>{p.fullName} · {p.document}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                    {([
                        ['signos', `Signos vitales (${vitals.length})`],
                        ['medicamentos', `Medicamentos (${medications.length})`],
                        ['bitacora', `Bitácora de turno (${careLogs.length})`],
                    ] as const).map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setTab(key)}
                            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                                tab === key
                                    ? 'bg-[#0d7377] text-white shadow-sm'
                                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {notice && <p role="status" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
                {error && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            </div>

            {tab === 'signos' && (
                <>
                    {canCreate && (
                        <form onSubmit={handleCreateVital} className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                            <h4 className="text-sm font-bold text-[#102a36]">Registrar signos vitales *</h4>
                            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                                <label className="text-xs font-semibold text-slate-700">
                                    Sistólica (60–260) *
                                    <input type="text" inputMode="numeric" value={systolic} onChange={(e) => setSystolic(sanitizeDigits(e.target.value, 3))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Diastólica (40–160) *
                                    <input type="text" inputMode="numeric" value={diastolic} onChange={(e) => setDiastolic(sanitizeDigits(e.target.value, 3))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    FC lpm (30–220) *
                                    <input type="text" inputMode="numeric" value={heartRate} onChange={(e) => setHeartRate(sanitizeDigits(e.target.value, 3))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Temp °C (34–42.5) *
                                    <input type="text" inputMode="decimal" value={temperature} onChange={(e) => setTemperature(sanitizeDecimal(e.target.value, 4))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    SpO2 % (50–100) *
                                    <input type="text" inputMode="numeric" value={spo2} onChange={(e) => setSpo2(sanitizeDigits(e.target.value, 3))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    FR rpm (8–45) *
                                    <input type="text" inputMode="numeric" value={respiratoryRate} onChange={(e) => setRespiratoryRate(sanitizeDigits(e.target.value, 2))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                            </div>
                            <label className="mt-3 block text-xs font-semibold text-slate-700">
                                Observaciones (opcional, máx. 500)
                                <input type="text" value={vitalObs} onChange={(e) => setVitalObs(e.target.value.slice(0, 500))} placeholder="Estado general durante la toma…" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                            </label>
                            <div className="mt-3 flex justify-end">
                                <button type="submit" disabled={submitting} className="rounded-xl bg-[#0d7377] px-5 py-2.5 text-sm font-semibold text-white">Guardar signos</button>
                            </div>
                        </form>
                    )}
                    <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm space-y-2">
                        {loading ? <p className="text-sm text-slate-500">Cargando…</p> : vitals.filter((v) => matchesSearch(v.patientId, v.patientName)).map((v) => (
                            <div key={v.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                                <div className="flex flex-wrap justify-between gap-2">
                                    <strong className="text-sm text-[#102a36]">{v.patientName}</strong>
                                    <span className="text-slate-500">{formatDateTime(v.recordedAt)}</span>
                                </div>
                                <p className="mt-1 text-slate-700">
                                    PA: <strong>{v.systolic}/{v.diastolic} mmHg</strong> · FC: <strong>{v.heartRate} lpm</strong> · Temp: <strong>{v.temperature} °C</strong> · SpO2: <strong>{v.spo2}%</strong> · FR: <strong>{v.respiratoryRate} rpm</strong>
                                </p>
                                {v.observations && <p className="mt-1 text-slate-600">{v.observations}</p>}
                            </div>
                        ))}
                    </div>
                </>
            )}

            {tab === 'medicamentos' && (
                <>
                    {canCreate && (
                        <form onSubmit={handleCreateMed} className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                            <h4 className="text-sm font-bold text-[#102a36]">Registrar administración de medicamento *</h4>
                            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                <label className="text-xs font-semibold text-slate-700">
                                    Medicamento (2–120 caracteres) *
                                    <input type="text" value={medication} onChange={(e) => setMedication(e.target.value.slice(0, 120))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Dosis (1–80 caracteres) *
                                    <input type="text" value={dose} onChange={(e) => setDose(e.target.value.slice(0, 80))} placeholder="Ej. 50 mg" required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Vía *
                                    <select value={route} onChange={(e) => setRoute(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal">
                                        <option value="Oral">Oral</option>
                                        <option value="Sublingual">Sublingual</option>
                                        <option value="Tópica">Tópica</option>
                                        <option value="Inhalatoria">Inhalatoria</option>
                                        <option value="Intramuscular">Intramuscular</option>
                                        <option value="Subcutánea">Subcutánea</option>
                                    </select>
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Hora *
                                    <input type="time" value={medTime} onChange={(e) => setMedTime(e.target.value)} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Estado *
                                    <select value={medStatus} onChange={(e) => setMedStatus(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal">
                                        <option value="ADMINISTRADO">Administrado</option>
                                        <option value="OMITIDO">Omitido</option>
                                        <option value="RECHAZADO">Rechazado</option>
                                    </select>
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Observaciones
                                    <input type="text" value={medNotes} onChange={(e) => setMedNotes(e.target.value.slice(0, 500))} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                            </div>
                            <div className="mt-3 flex justify-end">
                                <button type="submit" disabled={submitting} className="rounded-xl bg-[#0d7377] px-5 py-2.5 text-sm font-semibold text-white">Registrar medicamento</button>
                            </div>
                        </form>
                    )}
                    <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm space-y-2">
                        {loading ? <p className="text-sm text-slate-500">Cargando…</p> : medications.filter((m) => matchesSearch(m.patientId, m.patientName)).map((m) => (
                            <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                                <div className="flex flex-wrap justify-between gap-2">
                                    <strong className="text-sm text-[#102a36]">{m.patientName} · {m.medication} ({m.dose})</strong>
                                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-bold text-[#0d7377]">{m.status}</span>
                                </div>
                                <p className="mt-1 text-slate-600">Vía: {m.route} · Hora: {m.time} · Registrado: {formatDateTime(m.recordedAt)}</p>
                                {m.notes && <p className="mt-1 text-slate-600">{m.notes}</p>}
                            </div>
                        ))}
                    </div>
                </>
            )}

            {tab === 'bitacora' && (
                <>
                    {canCreate && (
                        <form onSubmit={handleCreateLog} className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                            <h4 className="text-sm font-bold text-[#102a36]">Registrar bitácora de turno *</h4>
                            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <label className="text-xs font-semibold text-slate-700">
                                    Turno *
                                    <select value={shift} onChange={(e) => setShift(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal">
                                        <option value="MAÑANA">Mañana</option>
                                        <option value="TARDE">Tarde</option>
                                        <option value="NOCHE">Noche</option>
                                    </select>
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Alimentación *
                                    <input type="text" value={feeding} onChange={(e) => setFeeding(e.target.value.slice(0, 120))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Higiene *
                                    <input type="text" value={hygiene} onChange={(e) => setHygiene(e.target.value.slice(0, 120))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Movilidad *
                                    <input type="text" value={mobility} onChange={(e) => setMobility(e.target.value.slice(0, 120))} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                                </label>
                            </div>
                            <label className="mt-3 block text-xs font-semibold text-slate-700">
                                Novedades del turno (5–2000 caracteres) *
                                <textarea value={logNotes} onChange={(e) => setLogNotes(e.target.value.slice(0, 2000))} rows={2} required className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" />
                            </label>
                            <div className="mt-3 flex justify-end">
                                <button type="submit" disabled={submitting} className="rounded-xl bg-[#0d7377] px-5 py-2.5 text-sm font-semibold text-white">Guardar bitácora</button>
                            </div>
                        </form>
                    )}
                    <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm space-y-2">
                        {loading ? <p className="text-sm text-slate-500">Cargando…</p> : careLogs.filter((l) => matchesSearch(l.patientId, l.patientName)).map((l) => (
                            <div key={l.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                                <div className="flex flex-wrap justify-between gap-2">
                                    <strong className="text-sm text-[#102a36]">{l.patientName} · Turno {l.shift}</strong>
                                    <span className="text-slate-500">{formatDateTime(l.recordedAt)}</span>
                                </div>
                                <p className="mt-1 text-slate-700">Alimentación: {l.feeding} · Higiene: {l.hygiene} · Movilidad: {l.mobility}</p>
                                <p className="mt-1 text-slate-600">{l.notes}</p>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </section>
    );
};
