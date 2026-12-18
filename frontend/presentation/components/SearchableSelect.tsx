import React, { useMemo, useState } from 'react';

export interface SearchableOption {
    value: string;
    label: string;
    searchText?: string;
}

interface SearchableSelectProps {
    label: string;
    value: string;
    options: SearchableOption[];
    placeholder?: string;
    searchPlaceholder?: string;
    disabled?: boolean;
    required?: boolean;
    onChange: (value: string) => void;
    className?: string;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
    label,
    value,
    options,
    placeholder = 'Selecciona una opción…',
    searchPlaceholder = 'Escribe para buscar…',
    disabled = false,
    required = false,
    onChange,
    className = '',
}) => {
    const [query, setQuery] = useState('');

    const filtered = useMemo(() => {
        const term = query.trim().toLocaleLowerCase();
        if (!term) return options;
        return options.filter((opt) => {
            const haystack = `${opt.label} ${opt.searchText ?? ''}`.toLocaleLowerCase();
            return haystack.includes(term) || opt.value === value;
        });
    }, [options, query, value]);

    return (
        <div className={`space-y-1.5 ${className}`}>
            <label className="block text-xs font-semibold text-slate-700">
                {label}
                <input
                    type="search"
                    value={query}
                    disabled={disabled}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={searchPlaceholder}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal text-slate-800 outline-none transition focus:border-teal-500 focus:bg-white"
                />
            </label>
            <select
                required={required}
                disabled={disabled}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                aria-label={label}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-65"
            >
                <option value="">{filtered.length === 0 ? 'Sin coincidencias…' : placeholder}</option>
                {filtered.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
        </div>
    );
};
