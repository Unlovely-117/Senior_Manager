import React from 'react';

interface AdminMenuProps {
    currentView: string;
    onSelectView: (view: string) => void;
}

const items = [
    { id: 'panel', label: 'Resumen', icon: '▦' },
    { id: 'profesionales', label: 'Profesionales', icon: '✚' },
    { id: 'adultos', label: 'Adultos mayores', icon: '♡' },
    { id: 'citas', label: 'Citas médicas', icon: '◷' },
    { id: 'sesiones', label: 'Sesiones clínicas', icon: '✦' },
    { id: 'cuidado-diario', label: 'Cuidado diario', icon: '♥' },
    { id: 'ejercicios', label: 'Ejercicios', icon: '↗' },
    { id: 'usuarios', label: 'Usuarios y roles', icon: '◎' },
    { id: 'asignaciones', label: 'Asignaciones', icon: '↔' },
    { id: 'permisos', label: 'Permisos', icon: '◇' },
    { id: 'auditoria', label: 'Auditoría y RLS', icon: '⚑' },
];

export const AdminMenu: React.FC<AdminMenuProps> = ({ currentView, onSelectView }) => (
    <nav aria-label="Menú de administración" className="grid grid-cols-1 gap-1 px-4 pb-4 sm:grid-cols-2 md:flex md:flex-col md:gap-0.5 md:px-3.5 md:py-2.5">
        {items.map((item) => {
            const isActive = currentView === item.id;
            return (
                <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectView(item.id)}
                    className={`group flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold transition md:min-h-[36px] md:py-1.5 md:text-[13px] ${
                        isActive
                            ? 'bg-white text-[#0b3545] shadow-md shadow-slate-950/15'
                            : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm transition ${
                        isActive ? 'bg-teal-50 text-[#0d7377]' : 'bg-white/10 text-teal-100 group-hover:bg-white/15'
                    }`} aria-hidden="true">
                        {item.icon}
                    </span>
                    <span className="leading-tight">{item.label}</span>
                </button>
            );
        })}
    </nav>
);
