import { useCallback, useEffect, useMemo, useState, type FC, type FormEvent } from 'react';
import {
    ApiRequestError,
    createDiseaseCatalogItem,
    createPatient,
    createPatientHistory,
    deactivatePatient,
    listAppointments,
    listCareLogs,
    listClinicalSessions,
    listDiseaseCatalog,
    listExerciseFollowUps,
    listExercisePlans,
    listMyPermissions,
    listPatientHistory,
    listPatients,
    listHistoricalPatients,
    listVitalSigns,
    reactivatePatient,
    updatePatient,
    updatePatientHistory,
} from '../../application/managementService';
import type {
    CareShiftLog,
    ClinicalRecord,
    ClinicalSession,
    DiseaseCatalogItem,
    ExercisePlan,
    VitalSignRecord,
} from '../../infrastructure/managementApi';
import type { Patient, PatientHistory, RolePermission } from '../../domain/models/management';
import { sanitizeDigits, sanitizeLettersOnly, validateTextBounds } from '../../domain/models/validation';
import { EvolutionCharts } from '../components/EvolutionCharts';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';

type Props = { isAdmin?: boolean };
type PatientForm = Omit<Patient, 'id' | 'active'>;
type ModalTab = 'datos' | 'antecedentes' | 'evolucion';

const DOCUMENT_REGEX = /^\d{6,10}$/;
const PHONE_REGEX = /^\d{7,10}$/;

const emptyPatient: PatientForm = {
    fullName: '', document: '', birthDate: null, phone: null, address: null, observations: null,
};

function formatBirthDate(value: string | null): string {
    if (!value) return 'No registrada';
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' });
}

function validatePatientForm(value: PatientForm): string | null {
    if (!value.fullName || !value.document || !value.birthDate || !value.phone) {
        return 'Completa todos los campos obligatorios (*): nombre completo, documento, fecha de nacimiento y teléfono.';
    }
    if (value.fullName.length < 3 || value.fullName.length > 120) {
        return 'El nombre completo debe tener entre 3 y 120 caracteres.';
    }
    if (!DOCUMENT_REGEX.test(value.document)) {
        return 'El documento de identidad debe contener solo números entre 6 y 10 dígitos.';
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.birthDate);
    if (!match) {
        return 'La fecha de nacimiento debe usar el formato AAAA-MM-DD.';
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const birth = new Date(year, month - 1, day);
    if (birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) {
        return 'La fecha de nacimiento no es válida.';
    }
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (birth > todayStart) {
        return 'La fecha de nacimiento no puede ser una fecha futura.';
    }
    const minSeniorBirth = new Date(today.getFullYear() - 60, today.getMonth(), today.getDate());
    const maxAgeBirth = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
    if (birth > minSeniorBirth) {
        return 'La fecha de nacimiento no es válida: el paciente debe ser un adulto mayor (entre 60 y 120 años).';
    }
    if (birth < maxAgeBirth) {
        return 'La fecha de nacimiento excede el rango máximo permitido (120 años).';
    }
    if (!PHONE_REGEX.test(value.phone)) {
        return 'El número de teléfono debe contener solo números (entre 7 y 10 dígitos).';
    }
    return null;
}

const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white';

export const ElderlyPage: FC<Props> = ({ isAdmin = false }) => {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [search, setSearch] = useState('');
    const [myPermissions, setMyPermissions] = useState<RolePermission[] | null>(null);
    const [showHistorical, setShowHistorical] = useState(false);

    const [selected, setSelected] = useState<Patient | null>(null);
    const [modalTab, setModalTab] = useState<ModalTab>('datos');
    const [editing, setEditing] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [form, setForm] = useState<PatientForm>(emptyPatient);
    const [dataAuthorization, setDataAuthorization] = useState(false);
    const [formError, setFormError] = useState('');

    const [history, setHistory] = useState<PatientHistory[]>([]);
    const [diseaseCatalog, setDiseaseCatalog] = useState<DiseaseCatalogItem[]>([]);
    const [showNewDiseaseForm, setShowNewDiseaseForm] = useState(false);
    const [newDiseaseName, setNewDiseaseName] = useState('');
    const [newDiseaseCategory, setNewDiseaseCategory] = useState('Cardiovascular');
    const [newDiseaseDescription, setNewDiseaseDescription] = useState('');
    const [newDiseaseRestrictions, setNewDiseaseRestrictions] = useState('');

    const [patientRoutines, setPatientRoutines] = useState<ExercisePlan[]>([]);
    const [patientAppointments, setPatientAppointments] = useState<ClinicalRecord[]>([]);
    const [patientFollowUps, setPatientFollowUps] = useState<ClinicalRecord[]>([]);
    const [patientVitals, setPatientVitals] = useState<VitalSignRecord[]>([]);
    const [patientLogs, setPatientLogs] = useState<CareShiftLog[]>([]);
    const [patientSessions, setPatientSessions] = useState<ClinicalSession[]>([]);
    const [evolutionLoading, setEvolutionLoading] = useState(false);

    const [loading, setLoading] = useState(true);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [historyError, setHistoryError] = useState('');
    const [historyNotice, setHistoryNotice] = useState('');
    const [editingHistoryId, setEditingHistoryId] = useState<string | null>(null);
    const [historyType, setHistoryType] = useState('');
    const [historyDescription, setHistoryDescription] = useState('');
    const [historyDate, setHistoryDate] = useState('');
    const [pendingPatientAction, setPendingPatientAction] = useState<{ patient: Patient; action: 'deactivate' | 'reactivate' } | null>(null);

    useEffect(() => {
        if (isAdmin) {
            setMyPermissions(null);
            return;
        }
        let active = true;
        listMyPermissions()
            .then((items) => { if (active) setMyPermissions(items); })
            .catch(() => { if (active) setMyPermissions([]); });
        return () => { active = false; };
    }, [isAdmin]);

    const permMap = useMemo(
        () => new Map((myPermissions ?? []).map((item) => [`${item.module}/${item.operation}`, item.allowed])),
        [myPermissions],
    );
    const canCreatePatient = isAdmin || (permMap.get('PACIENTES/CREATE') ?? true);
    const canUpdatePatient = isAdmin || (permMap.get('PACIENTES/UPDATE') ?? true);
    const canReadHistory = isAdmin || (permMap.get('ANTECEDENTES/READ') ?? true);
    const canCreateHistory = isAdmin || (permMap.get('ANTECEDENTES/CREATE') ?? true);
    const canUpdateHistory = isAdmin || (permMap.get('ANTECEDENTES/UPDATE') ?? false);
    const canCreateDisease = isAdmin || (permMap.get('ENFERMEDADES/CREATE') ?? true);

    const filteredPatients = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return patients;
        return patients.filter((p) =>
            p.fullName.toLowerCase().includes(term) || p.document.toLowerCase().includes(term),
        );
    }, [patients, search]);

    const reload = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = showHistorical ? await listHistoricalPatients() : await listPatients();
            setPatients(result);
            setSelected((current) => current ? result.find((item) => item.id === current.id) ?? null : null);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'No fue posible consultar los pacientes.');
        } finally {
            setLoading(false);
        }
    }, [showHistorical]);

    useEffect(() => {
        void reload();
        listDiseaseCatalog().then(setDiseaseCatalog).catch(() => setDiseaseCatalog([]));
    }, [reload]);

    useEffect(() => {
        setEditingHistoryId(null);
        setHistoryType('');
        setHistoryDescription('');
        setHistoryDate('');
        setHistoryNotice('');
        if (!selected) {
            setHistory([]);
            setHistoryError('');
            setHistoryLoading(false);
            return;
        }
        if (!canReadHistory) {
            setHistory([]);
            setHistoryLoading(false);
            setHistoryError('El acceso a los antecedentes clínicos de este paciente está restringido por la configuración de permisos.');
            return;
        }
        let active = true;
        setHistory([]);
        setHistoryLoading(true);
        setHistoryError('');
        listPatientHistory(selected.id)
            .then((items) => { if (active) setHistory(items); })
            .catch((cause: unknown) => {
                if (!active) return;
                if (cause instanceof ApiRequestError && cause.status === 403) {
                    setHistoryError('El acceso a los antecedentes clínicos de este paciente está restringido por la configuración de permisos.');
                } else {
                    setHistoryError(cause instanceof Error ? cause.message : 'No fue posible consultar los antecedentes.');
                }
            })
            .finally(() => { if (active) setHistoryLoading(false); });
        return () => { active = false; };
    }, [selected?.id, canReadHistory]);

    useEffect(() => {
        if (!selected) {
            setPatientRoutines([]);
            setPatientAppointments([]);
            setPatientFollowUps([]);
            setPatientVitals([]);
            setPatientLogs([]);
            setPatientSessions([]);
            setEvolutionLoading(false);
            return;
        }
        let active = true;
        setEvolutionLoading(true);
        Promise.allSettled([
            listExercisePlans(),
            listAppointments(),
            listExerciseFollowUps(),
            listVitalSigns(),
            listCareLogs(),
            listClinicalSessions(),
        ])
            .then(([plansResult, appointmentsResult, followUpsResult, vitalsResult, logsResult, sessionsResult]) => {
                if (!active) return;
                setPatientRoutines(plansResult.status === 'fulfilled' ? plansResult.value.filter((item) => item.patientId === selected.id) : []);
                setPatientAppointments(appointmentsResult.status === 'fulfilled' ? appointmentsResult.value.filter((item) => item.patientId === selected.id) : []);
                setPatientFollowUps(followUpsResult.status === 'fulfilled' ? followUpsResult.value.filter((item) => item.patientId === selected.id) : []);
                setPatientVitals(vitalsResult.status === 'fulfilled' ? vitalsResult.value.filter((item) => item.patientId === selected.id) : []);
                setPatientLogs(logsResult.status === 'fulfilled' ? logsResult.value.filter((item) => item.patientId === selected.id) : []);
                setPatientSessions(sessionsResult.status === 'fulfilled' ? sessionsResult.value.filter((item) => item.patientId === selected.id) : []);
            })
            .finally(() => { if (active) setEvolutionLoading(false); });
        return () => { active = false; };
    }, [selected?.id]);

    const openPatientModal = (patient: Patient, initialTab: ModalTab = 'datos', startEditing = false) => {
        setSelected(patient);
        setModalTab(initialTab);
        setFormError('');
        setError('');
        setNotice('');
        setEditing(startEditing);
        setForm({
            fullName: patient.fullName,
            document: patient.document,
            birthDate: patient.birthDate,
            phone: patient.phone,
            address: patient.address,
            observations: patient.observations,
        });
    };

    const closePatientModal = () => {
        setSelected(null);
        setEditing(false);
        setFormError('');
        setShowNewDiseaseForm(false);
    };

    const openCreateModal = () => {
        setForm(emptyPatient);
        setDataAuthorization(false);
        setFormError('');
        setError('');
        setNotice('');
        setIsCreateModalOpen(true);
    };

    const submitPatient = async (event: FormEvent<HTMLFormElement>, mode: 'create' | 'edit') => {
        event.preventDefault();
        setFormError('');
        setNotice('');
        const value: PatientForm = {
            fullName: form.fullName.trim(),
            document: form.document.trim(),
            birthDate: form.birthDate?.trim() || null,
            phone: form.phone?.trim() || null,
            address: form.address?.trim() || null,
            observations: form.observations?.trim() || null,
        };
        const validationError = validatePatientForm(value);
        if (validationError) {
            setFormError(validationError);
            return;
        }
        if (mode === 'create' && !dataAuthorization) {
            setFormError('Debes aceptar la autorización de tratamiento de datos personales (Habeas Data - Ley 1581 de 2012) para registrar al paciente.');
            return;
        }
        setSaving(true);
        try {
            if (mode === 'edit' && selected) {
                const updated = await updatePatient(selected.id, value);
                setSelected(updated);
                setEditing(false);
                setNotice('Ficha del paciente actualizada correctamente.');
            } else {
                await createPatient({ ...value, dataAuthorization: true });
                setIsCreateModalOpen(false);
                setForm(emptyPatient);
                setDataAuthorization(false);
                setNotice('Paciente registrado correctamente.');
            }
            await reload();
        } catch (cause) {
            setFormError(cause instanceof Error ? cause.message : 'No fue posible guardar el paciente.');
        } finally {
            setSaving(false);
        }
    };

    const deactivate = async (patient: Patient, confirmed = false) => {
        if (!confirmed) {
            setPendingPatientAction({ patient, action: 'deactivate' });
            return;
        }
        setError('');
        setNotice('');
        try {
            await deactivatePatient(patient.id);
            setNotice('Paciente desactivado; sus antecedentes se conservaron y sus citas pendientes fueron canceladas.');
            setSelected(null);
            await reload();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'No fue posible desactivar el paciente.');
        }
    };

    const reactivate = async (patient: Patient, confirmed = false) => {
        if (!confirmed) {
            setPendingPatientAction({ patient, action: 'reactivate' });
            return;
        }
        setError('');
        setNotice('');
        try {
            await reactivatePatient(patient.id);
            setNotice('Paciente reactivado correctamente.');
            setSelected(null);
            await reload();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'No fue posible reactivar el paciente.');
        }
    };

    const submitHistory = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selected) return;
        const type = historyType.trim();
        const description = historyDescription.trim();
        if (!type || !description || !historyDate) {
            setHistoryError('Completa todos los campos obligatorios (*): tipo, descripción y fecha.');
            return;
        }
        const histErr = validateTextBounds(type, 'El tipo de antecedente', 3, 80)
            || validateTextBounds(description, 'La descripción', 5, 500);
        if (histErr) {
            setHistoryError(histErr);
            return;
        }
        if (historyDate < '1900-01-01' || historyDate > new Date().toISOString().slice(0, 10)) {
            setHistoryError('La fecha del antecedente debe estar entre 1900-01-01 y hoy.');
            return;
        }
        if (selected.birthDate && historyDate < selected.birthDate) {
            setHistoryError(`No se puede registrar un antecedente antes de la fecha de nacimiento del paciente (${selected.birthDate}).`);
            return;
        }
        setSaving(true);
        setHistoryError('');
        setHistoryNotice('');
        try {
            const payload = { type, description, date: historyDate };
            if (editingHistoryId) {
                await updatePatientHistory(editingHistoryId, payload);
                setHistoryNotice('Antecedente actualizado.');
            } else {
                await createPatientHistory(selected.id, payload);
                setHistoryNotice('Antecedente registrado.');
            }
            setEditingHistoryId(null);
            setHistoryType('');
            setHistoryDescription('');
            setHistoryDate('');
            setHistory(await listPatientHistory(selected.id));
        } catch (cause) {
            setHistoryError(cause instanceof Error ? cause.message : 'No fue posible guardar el antecedente.');
        } finally {
            setSaving(false);
        }
    };

    const submitNewDisease = async () => {
        setHistoryError('');
        setHistoryNotice('');
        const err = validateTextBounds(newDiseaseName, 'El nombre de la enfermedad o condición', 3, 120)
            || validateTextBounds(newDiseaseDescription, 'La descripción de la enfermedad', 5, 500);
        if (err) {
            setHistoryError(err);
            return;
        }
        try {
            const res = await createDiseaseCatalogItem({
                name: newDiseaseName.trim(),
                category: newDiseaseCategory,
                description: newDiseaseDescription.trim(),
                suggestedRestrictions: newDiseaseRestrictions.trim(),
            });
            setDiseaseCatalog(await listDiseaseCatalog());
            setHistoryType(newDiseaseName.trim());
            if (!historyDescription.trim()) setHistoryDescription(newDiseaseDescription.trim());
            setNewDiseaseName('');
            setNewDiseaseDescription('');
            setNewDiseaseRestrictions('');
            setShowNewDiseaseForm(false);
            setHistoryNotice(res.message ?? 'Condición agregada al catálogo.');
        } catch (cause) {
            setHistoryError(cause instanceof Error ? cause.message : 'No se pudo agregar la enfermedad al catálogo.');
        }
    };

    const beginEditHistory = (item: PatientHistory) => {
        setEditingHistoryId(item.id);
        setHistoryType(item.type);
        setHistoryDescription(item.description);
        setHistoryDate(item.date);
        setHistoryError('');
        setHistoryNotice('');
    };

    const renderPatientFormFields = (mode: 'create' | 'edit') => (
        <form noValidate onSubmit={(event) => void submitPatient(event, mode)} className="space-y-4">
            <p className="text-xs text-slate-500">Los campos marcados con * son obligatorios.</p>
            {formError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{formError}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    Nombres completos (3–120 letras) *
                    <input
                        name="fullName"
                        required
                        maxLength={120}
                        placeholder="Nombres completos"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: sanitizeLettersOnly(e.target.value, 120) })}
                        className={inputClass}
                    />
                </label>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    Documento de identidad (6–10 dígitos) *
                    <input
                        name="document"
                        required
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="Solo números"
                        value={form.document}
                        onChange={(e) => setForm({ ...form, document: sanitizeDigits(e.target.value, 10) })}
                        className={inputClass}
                    />
                </label>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    Fecha de nacimiento *
                    <input
                        name="birthDate"
                        required
                        type="date"
                        value={form.birthDate ?? ''}
                        onChange={(e) => setForm({ ...form, birthDate: e.target.value || null })}
                        className={inputClass}
                    />
                </label>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    Teléfono (7–10 dígitos) *
                    <input
                        name="phone"
                        required
                        inputMode="tel"
                        maxLength={10}
                        placeholder="Solo números"
                        value={form.phone ?? ''}
                        onChange={(e) => setForm({ ...form, phone: sanitizeDigits(e.target.value, 10) || null })}
                        className={inputClass}
                    />
                </label>
            </div>
            <label className="block space-y-1 text-xs font-semibold text-slate-700">
                Dirección (opcional)
                <input
                    name="address"
                    placeholder="Dirección de residencia"
                    value={form.address ?? ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value || null })}
                    className={inputClass}
                />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-slate-700">
                Observaciones (opcional)
                <textarea
                    name="observations"
                    rows={3}
                    placeholder="Notas generales relevantes"
                    value={form.observations ?? ''}
                    onChange={(e) => setForm({ ...form, observations: e.target.value || null })}
                    className={inputClass}
                />
            </label>
            {mode === 'create' && (
                <label className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/60 p-3 text-xs leading-5 text-slate-700">
                    <input
                        type="checkbox"
                        checked={dataAuthorization}
                        onChange={(e) => setDataAuthorization(e.target.checked)}
                        required
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#0d7377]"
                    />
                    <span>
                        <strong>Autorización Habeas Data (Ley 1581 de 2012) *</strong> — Confirmo que el titular o su representante autorizó el tratamiento de datos personales y clínicos para fines de atención geriátrica.
                    </span>
                </label>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                    type="button"
                    onClick={() => mode === 'create' ? setIsCreateModalOpen(false) : setEditing(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                    Cancelar
                </button>
                <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#0d7377] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
                >
                    {saving ? 'Guardando…' : mode === 'edit' ? 'Guardar cambios' : 'Registrar paciente'}
                </button>
            </div>
        </form>
    );

    const showHistoryForm = Boolean(selected?.active && canReadHistory && (editingHistoryId ? canUpdateHistory : canCreateHistory));

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6 p-5 sm:p-8">
            <header className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#102a36] sm:text-3xl">Adultos mayores</h1>
                    <p className="mt-1 text-sm text-slate-500">Haz clic en un paciente para abrir su ficha completa en una ventana dedicada.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => setShowHistorical((value) => !value)}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        {showHistorical ? 'Ver activos' : 'Ver inactivos'}
                    </button>
                    {canCreatePatient && !showHistorical && (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="rounded-xl bg-[#0d7377] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
                        >
                            + Registrar paciente
                        </button>
                    )}
                </div>
            </header>

            <div className="no-print rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                <label className="block">
                    <span className="sr-only">Buscar paciente</span>
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar paciente por nombre o cédula…"
                        className={inputClass}
                    />
                </label>
            </div>

            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
            {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}
            {loading && <p role="status" className="text-sm text-slate-500">Cargando pacientes…</p>}

            {!loading && filteredPatients.length === 0 && !error ? (
                <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    {showHistorical ? 'No hay pacientes inactivos autorizados para consultar.' : 'No se encontraron pacientes con ese criterio.'}
                </p>
            ) : (
                <div className="no-print grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredPatients.map((patient) => (
                        <article
                            key={patient.id}
                            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md"
                        >
                            <div className="space-y-1.5">
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="text-base font-bold text-[#102a36]">{patient.fullName}</h2>
                                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${patient.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                        {patient.active ? 'Activo' : 'Inactivo'}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500">Cédula: <span className="font-medium text-slate-700">{patient.document}</span></p>
                                <p className="text-xs text-slate-500">Teléfono: <span className="font-medium text-slate-700">{patient.phone || 'No registrado'}</span></p>
                                <p className="text-xs text-slate-500">Nacimiento: <span className="font-medium text-slate-700">{formatBirthDate(patient.birthDate)}</span></p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                                <button
                                    type="button"
                                    onClick={() => openPatientModal(patient, 'datos', false)}
                                    className="flex-1 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-[#0d7377] transition hover:bg-teal-100"
                                >
                                    Abrir ficha
                                </button>
                                {patient.active && canUpdatePatient && (
                                    <button
                                        type="button"
                                        onClick={() => openPatientModal(patient, 'datos', true)}
                                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                    >
                                        Editar
                                    </button>
                                )}
                                {isAdmin && patient.active && (
                                    <button
                                        type="button"
                                        onClick={() => void deactivate(patient)}
                                        className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                                    >
                                        Desactivar
                                    </button>
                                )}
                                {isAdmin && !patient.active && (
                                    <button
                                        type="button"
                                        onClick={() => void reactivate(patient)}
                                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                                    >
                                        Reactivar
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {/* Modal: Registrar nuevo paciente */}
            <Modal
                open={isCreateModalOpen}
                title="Registrar nuevo paciente"
                subtitle="Ingresa los datos personales básicos del adulto mayor."
                size="lg"
                onClose={() => setIsCreateModalOpen(false)}
            >
                {renderPatientFormFields('create')}
            </Modal>

            {/* Modal: Ficha del paciente (ver / editar / antecedentes / evolución) */}
            <Modal
                open={selected !== null}
                title={selected?.fullName ?? 'Ficha del paciente'}
                subtitle={selected ? `Cédula ${selected.document} · ${formatBirthDate(selected.birthDate)}` : undefined}
                badge={selected ? (
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${selected.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {selected.active ? 'Activo' : 'Inactivo'}
                    </span>
                ) : undefined}
                size="xl"
                onClose={closePatientModal}
            >
                {selected && (
                    <div className="space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Secciones de la ficha">
                                {([
                                    ['datos', 'Datos y edición'],
                                    ['antecedentes', `Antecedentes (${history.length})`],
                                    ['evolucion', 'Evolución y gráficas'],
                                ] as const).map(([key, label]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        role="tab"
                                        aria-selected={modalTab === key}
                                        onClick={() => setModalTab(key)}
                                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                                            modalTab === key
                                                ? 'bg-[#0d7377] text-white shadow-sm'
                                                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-[#0d7377] transition hover:bg-teal-100"
                            >
                                Exportar reporte PDF
                            </button>
                        </div>

                        {modalTab === 'datos' && (
                            editing && selected.active && canUpdatePatient ? (
                                renderPatientFormFields('edit')
                            ) : (
                                <div className="space-y-5">
                                    <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
                                        <div><dt className="text-xs text-slate-500">Nombre completo</dt><dd className="mt-0.5 text-sm font-semibold text-[#102a36]">{selected.fullName}</dd></div>
                                        <div><dt className="text-xs text-slate-500">Documento de identidad</dt><dd className="mt-0.5 text-sm font-semibold text-[#102a36]">{selected.document || 'No registrado'}</dd></div>
                                        <div><dt className="text-xs text-slate-500">Fecha de nacimiento</dt><dd className="mt-0.5 text-sm font-semibold text-[#102a36]">{formatBirthDate(selected.birthDate)}</dd></div>
                                        <div><dt className="text-xs text-slate-500">Teléfono</dt><dd className="mt-0.5 text-sm font-semibold text-[#102a36]">{selected.phone || 'No registrado'}</dd></div>
                                        <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Dirección</dt><dd className="mt-0.5 text-sm font-semibold text-[#102a36]">{selected.address || 'No registrada'}</dd></div>
                                    </dl>
                                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                                        <h3 className="text-xs font-semibold text-slate-500">Observaciones generales</h3>
                                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selected.observations || 'No hay observaciones registradas.'}</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2.5">
                                        {selected.active && canUpdatePatient && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setForm({
                                                        fullName: selected.fullName,
                                                        document: selected.document,
                                                        birthDate: selected.birthDate,
                                                        phone: selected.phone,
                                                        address: selected.address,
                                                        observations: selected.observations,
                                                    });
                                                    setFormError('');
                                                    setEditing(true);
                                                }}
                                                className="rounded-xl bg-[#0d7377] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                                            >
                                                Editar ficha del paciente
                                            </button>
                                        )}
                                        {isAdmin && selected.active && (
                                            <button
                                                type="button"
                                                onClick={() => void deactivate(selected)}
                                                className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                                            >
                                                Desactivar paciente
                                            </button>
                                        )}
                                        {isAdmin && !selected.active && (
                                            <button
                                                type="button"
                                                onClick={() => void reactivate(selected)}
                                                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
                                            >
                                                Reactivar paciente
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )
                        )}

                        {modalTab === 'antecedentes' && (
                            <div className="space-y-4">
                                {historyError && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{historyError}</div>}
                                {historyNotice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{historyNotice}</div>}
                                {historyLoading && <p role="status" className="text-sm text-slate-500">Cargando antecedentes…</p>}
                                {!historyLoading && !historyError && canReadHistory && history.length === 0 && (
                                    <p className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500">No hay antecedentes registrados.</p>
                                )}
                                {!historyLoading && !historyError && canReadHistory && history.length > 0 && (
                                    <ul className="space-y-2.5">
                                        {history.map((item) => (
                                            <li key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-[#102a36]">{item.type} · <span className="font-normal text-slate-500">{item.date}</span></p>
                                                    <p className="mt-1 text-sm text-slate-700">{item.description}</p>
                                                </div>
                                                {selected.active && canUpdateHistory && (
                                                    <button
                                                        type="button"
                                                        className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                        onClick={() => beginEditHistory(item)}
                                                    >
                                                        Editar
                                                    </button>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {showHistoryForm && (
                                    <form noValidate onSubmit={(event) => void submitHistory(event)} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                                <h4 className="text-sm font-bold text-[#102a36]">{editingHistoryId ? 'Actualizar antecedente' : 'Agregar antecedente'}</h4>
                                                <p className="text-xs text-slate-500">Los campos marcados con * son obligatorios.</p>
                                            </div>
                                            {canCreateDisease && (
                                                <button type="button" onClick={() => setShowNewDiseaseForm((v) => !v)} className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-[#0d7377]">
                                                    {showNewDiseaseForm ? 'Cerrar nueva condición' : '+ Alimentar catálogo'}
                                                </button>
                                            )}
                                        </div>
                                        {showNewDiseaseForm && (
                                            <div className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/50 p-3 text-xs">
                                                <p className="font-bold text-[#102a36]">Agregar enfermedad o condición al catálogo</p>
                                                <div className="grid gap-2 sm:grid-cols-2">
                                                    <input placeholder="Nombre (3–120 caracteres) *" value={newDiseaseName} onChange={(e) => setNewDiseaseName(e.target.value.slice(0, 120))} className={inputClass} />
                                                    <select value={newDiseaseCategory} onChange={(e) => setNewDiseaseCategory(e.target.value)} className={inputClass}>
                                                        <option value="Cardiovascular">Cardiovascular</option>
                                                        <option value="Metabólica">Metabólica</option>
                                                        <option value="Osteomuscular">Osteomuscular</option>
                                                        <option value="Neurológica">Neurológica</option>
                                                        <option value="Respiratoria">Respiratoria</option>
                                                        <option value="Otra">Otra</option>
                                                    </select>
                                                </div>
                                                <input placeholder="Descripción clínica (5–500 caracteres) *" value={newDiseaseDescription} onChange={(e) => setNewDiseaseDescription(e.target.value.slice(0, 500))} className={inputClass} />
                                                <input placeholder="Restricciones sugeridas separadas por coma (opcional)" value={newDiseaseRestrictions} onChange={(e) => setNewDiseaseRestrictions(e.target.value.slice(0, 500))} className={inputClass} />
                                                <button type="button" onClick={() => void submitNewDisease()} className="rounded-lg bg-[#0d7377] px-3 py-1.5 font-semibold text-white">Guardar en catálogo</button>
                                            </div>
                                        )}
                                        {diseaseCatalog.length > 0 && (
                                            <label className="block space-y-1 text-xs font-semibold text-slate-700">
                                                Seleccionar del catálogo de enfermedades (opcional)
                                                <select
                                                    defaultValue=""
                                                    onChange={(e) => {
                                                        const found = diseaseCatalog.find((d) => d.id === e.target.value);
                                                        if (found) {
                                                            setHistoryType(found.name);
                                                            if (!historyDescription.trim()) setHistoryDescription(found.description);
                                                        }
                                                    }}
                                                    className={inputClass}
                                                >
                                                    <option value="">Elegir condición del catálogo…</option>
                                                    {diseaseCatalog.map((d) => (
                                                        <option key={d.id} value={d.id}>{d.category} — {d.name}</option>
                                                    ))}
                                                </select>
                                            </label>
                                        )}
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <label className="block space-y-1 text-xs font-semibold text-slate-700">
                                                Tipo de antecedente (3–80) *
                                                <input required minLength={3} maxLength={80} placeholder="Ej.: Hipertensión, Fractura" value={historyType} onChange={(e) => setHistoryType(e.target.value.slice(0, 80))} className={inputClass} />
                                            </label>
                                            <label className="block space-y-1 text-xs font-semibold text-slate-700">
                                                Fecha *
                                                <input required type="date" min={selected.birthDate ?? '1900-01-01'} max={new Date().toISOString().slice(0, 10)} value={historyDate} onChange={(e) => setHistoryDate(e.target.value)} className={inputClass} />
                                            </label>
                                        </div>
                                        <label className="block space-y-1 text-xs font-semibold text-slate-700">
                                            Descripción (5–500) *
                                            <textarea required minLength={5} maxLength={500} rows={2} placeholder="Detalles clínicos relevantes" value={historyDescription} onChange={(e) => setHistoryDescription(e.target.value.slice(0, 500))} className={inputClass} />
                                        </label>
                                        <div className="flex gap-2">
                                            <button disabled={saving} className="rounded-xl bg-[#0d7377] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{editingHistoryId ? 'Guardar cambios' : 'Guardar antecedente'}</button>
                                            {editingHistoryId && (
                                                <button type="button" className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600" onClick={() => { setEditingHistoryId(null); setHistoryType(''); setHistoryDescription(''); setHistoryDate(''); }}>
                                                    Cancelar
                                                </button>
                                            )}
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}

                        {modalTab === 'evolucion' && (
                            evolutionLoading ? (
                                <p role="status" className="text-sm text-slate-500">Cargando evolución clínica…</p>
                            ) : (
                                <div className="space-y-4">
                                    <EvolutionCharts vitals={patientVitals} sessions={patientSessions} />

                                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Resumen de cuidado diario</h4>
                                        <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                                            <div className="rounded-xl border border-slate-200 bg-white p-3">
                                                <p className="font-semibold text-[#102a36]">Últimos signos vitales ({patientVitals.length})</p>
                                                {patientVitals[0] ? (
                                                    <p className="mt-1 text-slate-600">PA {patientVitals[0].systolic}/{patientVitals[0].diastolic} · FC {patientVitals[0].heartRate} · SpO2 {patientVitals[0].spo2}%</p>
                                                ) : <p className="mt-1 text-slate-400">Sin registros</p>}
                                            </div>
                                            <div className="rounded-xl border border-slate-200 bg-white p-3">
                                                <p className="font-semibold text-[#102a36]">Bitácora de turno ({patientLogs.length})</p>
                                                {patientLogs[0] ? (
                                                    <p className="mt-1 text-slate-600">Turno {patientLogs[0].shift}: {patientLogs[0].notes.slice(0, 60)}</p>
                                                ) : <p className="mt-1 text-slate-400">Sin registros</p>}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Rutinas de ejercicio ({patientRoutines.length})</h4>
                                            {patientRoutines.length === 0 ? <p className="text-xs text-slate-500">Sin rutinas registradas.</p> : (
                                                <ul className="space-y-2">
                                                    {patientRoutines.map((routine) => (
                                                        <li key={routine.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <span className="font-semibold text-slate-800">{routine.exerciseName}</span>
                                                                <span className={`rounded-full px-2 py-0.5 font-semibold ${routine.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{routine.active ? 'Activa' : 'Histórica'}</span>
                                                            </div>
                                                            <p className="mt-1 text-slate-600">{routine.frequency}</p>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                        <div className="space-y-2">
                                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Citas ({patientAppointments.length})</h4>
                                            {patientAppointments.length === 0 ? <p className="text-xs text-slate-500">Sin citas registradas.</p> : (
                                                <ul className="space-y-2">
                                                    {patientAppointments.map((appointment) => (
                                                        <li key={appointment.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <span className="font-semibold text-slate-800">{appointment.item}</span>
                                                                <span className="rounded-full bg-cyan-50 px-2 py-0.5 font-semibold text-cyan-800">{appointment.notes}</span>
                                                            </div>
                                                            <p className="mt-1 text-slate-600">{new Date(appointment.date).toLocaleString('es-CO')}</p>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    </div>

                                    {patientFollowUps.length > 0 && (
                                        <div className="space-y-2">
                                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Seguimientos de actividad ({patientFollowUps.length})</h4>
                                            <ul className="space-y-2">
                                                {patientFollowUps.map((followUp) => (
                                                    <li key={followUp.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                                                        <p className="font-semibold text-slate-800">{followUp.item}</p>
                                                        <p className="mt-1 text-slate-600">{followUp.notes}</p>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            )
                        )}
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={pendingPatientAction !== null}
                title={pendingPatientAction?.action === 'deactivate' ? 'Desactivar paciente' : 'Reactivar paciente'}
                message={
                    pendingPatientAction?.action === 'deactivate'
                        ? `¿Desactivar a ${pendingPatientAction.patient.fullName}? Sus antecedentes se conservarán y sus citas pendientes serán canceladas.`
                        : pendingPatientAction
                            ? `¿Reactivar a ${pendingPatientAction.patient.fullName}? Volverá a aparecer en la lista de pacientes activos.`
                            : ''
                }
                confirmLabel={pendingPatientAction?.action === 'deactivate' ? 'Desactivar' : 'Reactivar'}
                tone={pendingPatientAction?.action === 'deactivate' ? 'danger' : 'primary'}
                onCancel={() => setPendingPatientAction(null)}
                onConfirm={() => {
                    const action = pendingPatientAction;
                    setPendingPatientAction(null);
                    if (!action) return;
                    if (action.action === 'deactivate') void deactivate(action.patient, true);
                    else void reactivate(action.patient, true);
                }}
            />
        </section>
    );
};
