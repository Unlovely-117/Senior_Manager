import React, { useMemo, useState } from 'react';
import type { ClinicalSession, VitalSignRecord } from '../../infrastructure/managementApi';

interface EvolutionChartsProps {
    vitals: VitalSignRecord[];
    sessions: ClinicalSession[];
}

const buildPolyline = (values: number[], width: number, height: number, minVal: number, maxVal: number): string => {
    if (values.length === 0) return '';
    const span = Math.max(1, maxVal - minVal);
    return values.map((val, idx) => {
        const x = values.length === 1 ? width / 2 : (idx / (values.length - 1)) * (width - 24) + 12;
        const y = height - 16 - ((val - minVal) / span) * (height - 32);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
};

export const EvolutionCharts: React.FC<EvolutionChartsProps> = ({ vitals, sessions }) => {
    const [windowDays, setWindowDays] = useState<7 | 30 | 90>(30);

    const cutoffMs = useMemo(() => Date.now() - windowDays * 24 * 60 * 60 * 1000, [windowDays]);

    const filteredVitals = useMemo(
        () => vitals.filter((v) => new Date(v.recordedAt).getTime() >= cutoffMs).slice().reverse(),
        [vitals, cutoffMs],
    );

    const completedSessions = useMemo(
        () => sessions
            .filter((s) => s.status === 'COMPLETADA' && s.metrics && new Date(s.completedDate ?? s.scheduledDate).getTime() >= cutoffMs)
            .slice()
            .reverse(),
        [sessions, cutoffMs],
    );

    const systolicPoints = buildPolyline(filteredVitals.map((v) => v.systolic), 320, 120, 60, 220);
    const heartRatePoints = buildPolyline(filteredVitals.map((v) => v.heartRate), 320, 120, 40, 180);
    const painPoints = buildPolyline(completedSessions.map((s) => s.metrics?.painScale ?? 0), 320, 120, 0, 10);
    const compliancePoints = buildPolyline(completedSessions.map((s) => s.metrics?.compliancePercent ?? 0), 320, 120, 0, 100);

    return (
        <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0d7377]">Evolución clínica</p>
                    <h4 className="text-sm font-bold text-[#102a36]">Tendencias de signos vitales y sesiones</h4>
                </div>
                <div className="no-print flex gap-1.5">
                    {([7, 30, 90] as const).map((days) => (
                        <button
                            key={days}
                            type="button"
                            onClick={() => setWindowDays(days)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                windowDays === days ? 'bg-[#0d7377] text-white' : 'border border-slate-200 bg-white text-slate-600'
                            }`}
                        >
                            {days}d
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs font-bold text-[#102a36]">Signos vitales ({filteredVitals.length} registros)</p>
                    {filteredVitals.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-500">Sin signos vitales en los últimos {windowDays} días.</p>
                    ) : (
                        <>
                            <svg viewBox="0 0 320 120" className="mt-2 h-28 w-full overflow-visible">
                                <polyline fill="none" stroke="#0d7377" strokeWidth="2.5" points={systolicPoints} />
                                <polyline fill="none" stroke="#f97316" strokeWidth="2" strokeDasharray="4 3" points={heartRatePoints} />
                            </svg>
                            <p className="mt-1 text-[11px] text-slate-600">
                                <span className="font-semibold text-[#0d7377]">― Sistólica</span> · <span className="font-semibold text-orange-600">--- FC (lpm)</span>
                            </p>
                        </>
                    )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs font-bold text-[#102a36]">Métricas de sesión ({completedSessions.length} completadas)</p>
                    {completedSessions.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-500">Sin sesiones completadas en los últimos {windowDays} días.</p>
                    ) : (
                        <>
                            <svg viewBox="0 0 320 120" className="mt-2 h-28 w-full overflow-visible">
                                <polyline fill="none" stroke="#16a34a" strokeWidth="2.5" points={compliancePoints} />
                                <polyline fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 3" points={painPoints} />
                            </svg>
                            <p className="mt-1 text-[11px] text-slate-600">
                                <span className="font-semibold text-emerald-700">― Cumplimiento (%)</span> · <span className="font-semibold text-red-600">--- Dolor (0–10)</span>
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
