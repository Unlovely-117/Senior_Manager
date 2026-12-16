import React, { useState, type ReactNode } from 'react';

interface CollapsibleCardProps {
    title: string;
    subtitle?: string;
    defaultOpen?: boolean;
    open?: boolean;
    onToggle?: (open: boolean) => void;
    badge?: string;
    children: ReactNode;
    className?: string;
}

export const CollapsibleCard: React.FC<CollapsibleCardProps> = ({
    title,
    subtitle,
    defaultOpen = true,
    open: controlledOpen,
    onToggle,
    badge,
    children,
    className = '',
}) => {
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;

    const handleToggle = () => {
        const next = !isOpen;
        if (controlledOpen === undefined) {
            setUncontrolledOpen(next);
        }
        onToggle?.(next);
    };

    return (
        <section className={`rounded-2xl border border-slate-100 bg-white shadow-sm ${className}`}>
            <button
                type="button"
                aria-expanded={isOpen}
                onClick={handleToggle}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50/70 sm:px-6"
            >
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-[#102a36] sm:text-lg">{title}</h2>
                        {badge && (
                            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0d7377]">
                                {badge}
                            </span>
                        )}
                    </div>
                    {subtitle && <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{subtitle}</p>}
                </div>
                <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                    }`}
                >
                    ▾
                </span>
            </button>
            {isOpen && <div className="border-t border-slate-100 p-5 sm:p-6">{children}</div>}
        </section>
    );
};
