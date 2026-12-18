import React, { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
    createCareLog,
    createVitalSign,
    listCareLogs,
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
import type { CareShiftLog, VitalSignRecord } from '../../infrastructure/managementApi';
import { SearchableSelect } from '../components/SearchableSelect';

const formatDateTime = (value: string): string => {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
};

export const DailyCarePage: React.FC<{ role: AccountRole }> = ({ role }) => {
    const [tab, setTab] = useState<'signos' | 'bitacora'>('signos');
    const [patients, setPatients] = useState<Patient[]>([]);
    const [vitals, setVitals] = useState<VitalSignRecord[]>([]);
    const [careLogs, setCareLogs] = useState<CareShiftLog[]>([]);
    const [permissions, setPermissions] = useState<RolePermission[]>([]);
    const [search, setSearch] = useState('');
    const [filterPatientId, setFilterPatientId] = useState('');
    const [formPatientId, setFormPatientId] = useState('');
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
            const [pts, v, l, perms] = await Promise.all([
                listPatients().catch(() => [] as Patient[]),
                listVitalSigns(),
                listCareLogs(),
                role === 'admin' ? Promise.resolve([] as RolePermission[]) : listMyPermissions().catch(() => [] as RolePermission[]),
            ]);
            setPatients(pts.filter((p) => p.active));
            setVitals(v);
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

    const patientOptions = useMemo(
        () => patients.map((p) => ({
            value: p.id,
            label: `${p.fullName} · ${p.document}`,
            searchText: `${p.fullName} ${p.document}`,
        })),
        [patients],
    );

    const matchesSearch = (patientId: string, patientName: string) => {
        if (filterPatientId && patientId !== filterPatientId) return false;
        const term = search.trim().toLowerCase();
        return !term || patientName.toLowerCase().includes(term);
    };

    const handleCreateVital = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setNotice('');
        if (!formPatientId) {
            setError('Selecciona un adulto mayor activo antes de registrar los signos vitales.');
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
                patientId: formPatientId,
                systolic,
                diastolic,
                heartRate,
                temperature,
                spo2,
                respiratoryRate,
                observations: vitalObs.trim(),
            });
            setNotice(res.message ?? 'Signos vitales registrados correctamente.');
            setVitalObs('');
            await loadAll();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudieron registrar los signos vitales.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCreateLog = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setNotice('');
        if (!formPatientId) {
            setError('Selecciona un adulto mayor activo antes de registrar la bitácora.');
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
                patientId: formPatientId,
                shift,
                feeding: feeding.trim(),
                hygiene: hygiene.trim(),
                mobility: mobility.trim(),
                notes: logNotes.trim(),
            });
            setNotice(res.message ?? 'Bitácora de turno guardada.');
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
                        <h3 className="text-lg font-bold text-[#102a36]">Signos vitales y bitácora de turno</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Filtrar historial por paciente…"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:w-64"
                        />
                        <select
                            value={filterPatientId}
                            onChange={(e) => setFilterPatientId(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:w-64"
                        >
                            <option value="">Todos los pacientes activos ({patients.length})</option>
                            {patients.map((p) => (
                                <option key={p.id} value={p.id}>{p.fullName} · {p.document}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                    {([
                        ['signos', `Signos vitales (${vitals.length})`],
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
                            <p className="mt-0.5 text-xs text-slate-500">Solo se muestran pacientes activos disponibles para tu rol.</p>
                            <div className="mt-3">
                                <SearchableSelect
                                    label="Paciente activo *"
                                    value={formPatientId}
                                    options={patientOptions}
                                    placeholder="Selecciona un paciente activo…"
                                    searchPlaceholder="Buscar paciente por nombre o documento…"
                                    required
                                    onChange={setFormPatientId}
                                />
                            </div>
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
                                <button type="submit" disabled={submitting || patients.length === 0} className="rounded-xl bg-[#0d7377] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Guardar signos</button>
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

            {tab === 'bitacora' && (
                <>
                    {canCreate && (
                        <form onSubmit={handleCreateLog} className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                            <h4 className="text-sm font-bold text-[#102a36]">Registrar bitácora de turno *</h4>
                            <p className="mt-0.5 text-xs text-slate-500">Solo se muestran pacientes activos disponibles para tu rol.</p>
                            <div className="mt-3">
                                <SearchableSelect
                                    label="Paciente activo *"
                                    value={formPatientId}
                                    options={patientOptions}
                                    placeholder="Selecciona un paciente activo…"
                                    searchPlaceholder="Buscar paciente por nombre o documento…"
                                    required
                                    onChange={setFormPatientId}
                                />
                            </div>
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
                                <button type="submit" disabled={submitting || patients.length === 0} className="rounded-xl bg-[#0d7377] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Guardar bitácora</button>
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
