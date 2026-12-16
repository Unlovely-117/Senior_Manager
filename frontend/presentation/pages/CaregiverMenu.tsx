import React from 'react';

interface CaregiverMenuProps {
    currentView: string;
    onSelectView: (view: string) => void;
}

const items = [
    { id: 'cuidado-diario', label: 'Cuidado diario', icon: '♥' },
    { id: 'mis-pacientes', label: 'Adultos mayores', icon: '♡' },
];

export const CaregiverMenu: React.FC<CaregiverMenuProps> = ({ currentView, onSelectView }) => (
    <nav aria-label="Menú de cuidador" className="grid grid-cols-1 gap-1.5 px-4 pb-4 sm:grid-cols-2 md:flex md:flex-col md:px-4 md:py-4">
        {items.map((item) => {
            const active = currentView === item.id;
            return (
                <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => onSelectView(item.id)}
                    className={`group flex min-h-[44px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                        active ? 'bg-white text-[#0b3545] shadow-lg shadow-slate-950/15' : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg ${active ? 'bg-teal-50 text-[#0d7377]' : 'bg-white/10 text-teal-100'}`} aria-hidden="true">
                        {item.icon}
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">{item.label}</span>
                </button>
            );
        })}
    </nav>
);
