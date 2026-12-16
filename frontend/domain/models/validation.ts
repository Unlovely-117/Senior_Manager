export function sanitizeDigits(value: string, maxLength?: number): string {
    const digits = value.replace(/\D+/g, '');
    return maxLength !== undefined ? digits.slice(0, maxLength) : digits;
}

export function sanitizeLettersOnly(value: string, maxLength?: number): string {
    const cleaned = value.replace(/[^\p{L}\s]/gu, '').replace(/\s{2,}/g, ' ');
    return maxLength !== undefined ? cleaned.slice(0, maxLength) : cleaned;
}

export function sanitizeDecimal(value: string, maxLength = 6): string {
    let seenDot = false;
    let result = '';
    for (const ch of value.replace(',', '.')) {
        if (ch >= '0' && ch <= '9') {
            result += ch;
        } else if (ch === '.' && !seenDot) {
            seenDot = true;
            result += result.length === 0 ? '0.' : '.';
        }
        if (result.length >= maxLength) break;
    }
    return result;
}

export function validateTextBounds(value: string, label: string, min: number, max: number): string | null {
    const trimmed = value.trim();
    if (trimmed.length < min) {
        return `${label} debe tener al menos ${min} caracteres.`;
    }
    if (trimmed.length > max) {
        return `${label} no puede superar los ${max} caracteres.`;
    }
    return null;
}

export function validateDigitsBounds(value: string, label: string, min: number, max: number): string | null {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
        return `${label} debe contener solo números.`;
    }
    if (trimmed.length < min || trimmed.length > max) {
        return `${label} debe tener entre ${min} y ${max} dígitos.`;
    }
    return null;
}

export function validateIntRange(value: string, label: string, min: number, max: number, required = true): string | null {
    const trimmed = value.trim();
    if (!trimmed) {
        return required ? `${label} es obligatorio.` : null;
    }
    if (!/^-?\d+$/.test(trimmed)) {
        return `${label} debe ser un número entero.`;
    }
    const parsed = Number(trimmed);
    if (parsed < min || parsed > max) {
        return `${label} debe estar entre ${min} y ${max}.`;
    }
    return null;
}

export function validateDecimalRange(value: string, label: string, min: number, max: number, required = true): string | null {
    const trimmed = value.trim().replace(',', '.');
    if (!trimmed) {
        return required ? `${label} es obligatorio.` : null;
    }
    const parsed = Number(trimmed);
    if (Number.isNaN(parsed)) {
        return `${label} debe ser un número válido.`;
    }
    if (parsed < min || parsed > max) {
        return `${label} debe estar entre ${min} y ${max}.`;
    }
    return null;
}
