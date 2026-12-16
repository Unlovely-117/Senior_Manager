import React from 'react';

interface ProfessionalMenuProps {
    currentView: string;
    onSelectView: (view: string) => void;
}

const items = [
    { id: 'mi-panel', label: 'Mi panel', icon: '⌂', status: '' },
    { id: 'mis-pacientes', label: 'Adultos mayores', icon: '♡', status: '' },
    { id: 'agenda', label: 'Agenda y citas', icon: '◷', status: '' },
    { id: 'sesiones', label: 'Sesiones clínicas', icon: '✦', status: '' },
    { id: 'cuidado-diario', label: 'Cuidado diario', icon: '♥', status: '' },
    { id: 'ejercicios', label: 'Ejercicios', icon: '↗', status: '' },
    { id: 'mi-ficha', label: 'Mi ficha profesional', icon: '▤', status: '' },
];

export const ProfessionalMenu: React.FC<ProfessionalMenuProps> = ({ currentView, onSelectView }) => (
    <nav aria-label="Menú profesional" className="grid grid-cols-1 gap-1 px-4 pb-4 sm:grid-cols-2 md:flex md:flex-col md:gap-0.5 md:px-3.5 md:py-2.5">
        {items.map((item) => {
            const active = currentView === item.id;
            return (
                <button key={item.id} type="button" aria-current={active ? 'page' : undefined}
                    onClick={() => onSelectView(item.id)}
                    className={`group flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold transition md:min-h-[36px] md:py-1.5 md:text-[13px] ${active ? 'bg-white text-[#0b3545] shadow-md shadow-slate-950/15' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm ${active ? 'bg-teal-50 text-[#0d7377]' : 'bg-white/10 text-teal-100'}`} aria-hidden="true">{item.icon}</span>
                    <span className="min-w-0 flex-1 leading-tight">{item.label}</span>
                    {item.status && <span className="hidden rounded-full bg-amber-100/15 px-2 py-1 text-[9px] font-semibold leading-tight text-amber-100 lg:inline">Próximamente</span>}
                </button>
            );
        })}
    </nav>
);
