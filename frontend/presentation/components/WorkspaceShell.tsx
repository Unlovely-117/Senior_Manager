import React, { useState, type ReactNode } from 'react';
import { BrandMark } from './BrandMark';

interface WorkspaceShellProps {
    workspaceLabel: string;
    pageTitle: string;
    welcomeText: string;
    userName: string;
    userEmail: string;
    themeButton: ReactNode;
    menu: ReactNode;
    onSignOut: () => void;
    children: ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
    workspaceLabel,
    pageTitle,
    welcomeText,
    userName,
    userEmail,
    themeButton,
    menu,
    onSignOut,
    children,
}) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const initials = userName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join('')
        .toLocaleUpperCase();

    return (
        <div className="min-h-screen overflow-x-hidden bg-[#f2f7f7] text-slate-900 md:fixed md:inset-0 md:h-dvh md:overflow-hidden">
            <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-4 md:h-full md:min-h-0 md:flex-row md:gap-5 md:p-5 lg:gap-6 lg:p-6">
                <aside className="sticky top-0 z-30 shrink-0 overflow-hidden bg-gradient-to-br from-[#071b2c] via-[#0b3545] to-[#0d7377] text-white shadow-xl shadow-teal-950/10 md:static md:flex md:h-full md:w-60 md:flex-col md:rounded-[28px] lg:w-64">
                    <div className="flex items-center justify-between px-5 py-3.5 md:px-5 md:pb-1 md:pt-4">
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white shadow-inner ring-1 ring-white/20">
                                <BrandMark className="h-7 w-7" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="whitespace-nowrap text-[17px] font-bold leading-none tracking-normal">
                                    Senior<span className="text-teal-200">-Manage</span>
                                </h1>
                                <p className="mt-1.5 text-[11px] font-medium tracking-wide text-white/70">
                                    Gestión geriátrica
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            aria-expanded={mobileMenuOpen}
                            aria-controls="workspace-nav"
                            onClick={() => setMobileMenuOpen((open) => !open)}
                            className="min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 md:hidden"
                        >
                            {mobileMenuOpen ? 'Cerrar ✕' : 'Menú ☰'}
                        </button>
                    </div>

                    <div className="hidden px-5 pt-2 md:block">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-100/70">
                            Espacio de trabajo
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-white/95">{workspaceLabel}</p>
                    </div>

                    <div
                        id="workspace-nav"
                        onClick={() => setMobileMenuOpen(false)}
                        className={`${mobileMenuOpen ? 'block max-h-[60vh] overflow-y-auto' : 'hidden'} md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto sidebar-scroll`}
                    >
                        {menu}
                    </div>

                    <div className="hidden shrink-0 border-t border-white/10 p-3.5 md:block">
                        <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.08] p-2.5">
                            <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-200/15 text-xs font-bold text-teal-100"
                                aria-hidden="true"
                            >
                                {initials}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-white">{userName}</p>
                                <p className="truncate text-[11px] text-white/60">{userEmail}</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onSignOut}
                            className="mt-2 min-h-[40px] w-full rounded-xl px-3 py-1.5 text-left text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
                        >
                            <span aria-hidden="true" className="mr-2">↪</span> Cerrar sesión
                        </button>
                    </div>
                </aside>

                <main className="flex min-w-0 flex-1 flex-col md:h-full md:min-h-0">
                    <header className="mx-3 shrink-0 flex items-center justify-between gap-2.5 rounded-2xl border border-white bg-white/95 px-3.5 py-3 shadow-sm shadow-slate-900/[0.05] sm:mx-4 sm:gap-4 sm:px-5 sm:py-4 md:mx-0 md:rounded-[22px] md:px-6">
                        {themeButton}
                        <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0d7377]">
                                Senior-Manage · {workspaceLabel}
                            </p>
                            <h2 className="mt-1 truncate text-lg font-bold tracking-tight text-[#102a36] sm:text-xl">
                                {pageTitle}
                            </h2>
                            <p className="mt-1 hidden text-xs text-slate-500 sm:block">{welcomeText}</p>
                        </div>
                        <button
                            type="button"
                            onClick={onSignOut}
                            className="min-h-[44px] shrink-0 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-[#0d7377] md:hidden"
                        >
                            Salir
                        </button>
                        <span className="hidden shrink-0 items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 sm:inline-flex">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            Sesión activa
                        </span>
                    </header>
                    <div className="min-h-0 flex-1 md:overflow-y-auto md:overflow-x-hidden md:pr-1">
                        {children}
                        <footer className="px-5 pb-5 pt-2 text-center text-[11px] text-slate-400 md:px-2">
                            © 2026 Senior-Manage · Cuidado que conecta
                        </footer>
                    </div>
                </main>
            </div>
        </div>
    );
};
