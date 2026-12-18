import React, { useEffect, type ReactNode } from 'react';

interface ModalProps {
    open: boolean;
    title: string;
    subtitle?: string;
    badge?: ReactNode;
    size?: 'md' | 'lg' | 'xl';
    onClose: () => void;
    children: ReactNode;
    footer?: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
};

export const Modal: React.FC<ModalProps> = ({
    open,
    title,
    subtitle,
    badge,
    size = 'lg',
    onClose,
    children,
    footer,
}) => {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="no-print fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-[2px] sm:p-6"
            role="presentation"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onClick={(event) => event.stopPropagation()}
                className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl ${SIZE_CLASSES[size]}`}
            >
                <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate text-lg font-bold text-[#102a36] sm:text-xl">{title}</h2>
                            {badge}
                        </div>
                        {subtitle && <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar ventana"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                        ✕
                    </button>
                </header>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
                {footer && (
                    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
                        {footer}
                    </footer>
                )}
            </div>
        </div>
    );
};
