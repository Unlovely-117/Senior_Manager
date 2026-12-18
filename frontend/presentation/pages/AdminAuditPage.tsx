import React, { useEffect, useState } from 'react';
import { listAuditEvents, listRlsAudit } from '../../application/managementService';
import type { AuditEvent, RlsTableStatus } from '../../infrastructure/managementApi';

const formatDateTime = (value: string): string => {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
};

export const AdminAuditPage: React.FC = () => {
    const [events, setEvents] = useState<AuditEvent[]>([]);
    const [rlsTables, setRlsTables] = useState<RlsTableStatus[]>([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        setLoading(true);
        Promise.all([listAuditEvents(), listRlsAudit()])
            .then(([ev, rls]) => {
                if (!active) return;
                setEvents(ev);
                setRlsTables(rls);
            })
            .catch((err: unknown) => {
                if (active) setError(err instanceof Error ? err.message : 'No se pudo cargar la auditoría.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, []);

    return (
        <section className="mx-auto w-full max-w-7xl space-y-6 p-5 sm:p-8">
            <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0d7377]">Seguridad y cumplimiento</p>
                <h3 className="text-lg font-bold text-[#102a36]">Auditoría de eventos y políticas PostgreSQL RLS</h3>
                {error && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            </div>

            <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                <h4 className="text-sm font-bold text-[#102a36]">Estado de aislamiento RLS por tabla clínica</h4>
                {loading ? <p className="mt-3 text-sm text-slate-500">Verificando políticas…</p> : (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {rlsTables.map((t) => (
                            <div key={t.tableName} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                                <p className="font-mono font-bold text-[#102a36]">{t.tableName}</p>
                                <p className={`mt-1 font-semibold ${t.rlsEnabled ? 'text-emerald-700' : 'text-red-700'}`}>
                                    {t.rlsEnabled ? 'RLS activo' : 'RLS inactivo'}
                                </p>
                                <p className="mt-0.5 text-slate-500">Políticas configuradas: {t.policyCount}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="rounded-[24px] border border-white bg-white/95 p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h4 className="text-sm font-bold text-[#102a36]">Bitácora de eventos auditados ({events.length})</h4>
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar por acción, entidad o actor…"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:w-72"
                    />
                </div>
                {loading ? <p className="mt-3 text-sm text-slate-500">Cargando eventos…</p> : events.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">Aún no hay eventos registrados.</p>
                ) : (
                    <div className="mt-3 space-y-2">
                        {events
                            .filter((ev) => {
                                const term = search.trim().toLowerCase();
                                if (!term) return true;
                                return ev.action.toLowerCase().includes(term)
                                    || ev.entity.toLowerCase().includes(term)
                                    || ev.actorEmail.toLowerCase().includes(term)
                                    || ev.summary.toLowerCase().includes(term);
                            })
                            .map((ev) => (
                            <div key={ev.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                                <div className="flex flex-wrap justify-between gap-2">
                                    <span className="font-bold text-[#102a36]">{ev.action} · {ev.entity}</span>
                                    <span className="text-slate-500">{formatDateTime(ev.occurredAt)}</span>
                                </div>
                                <p className="mt-1 text-slate-700">{ev.summary}</p>
                                <p className="mt-0.5 text-slate-500">Actor: {ev.actorEmail} ({ev.actorRole})</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};
