

function parseHex(hex: string): [number, number, number] {
    const normalized = hex.replace('#', '');
    const full = normalized.length === 3
        ? normalized.split('').map((c) => c + c).join('')
        : normalized;
    return [
        parseInt(full.slice(0, 2), 16),
        parseInt(full.slice(2, 4), 16),
        parseInt(full.slice(4, 6), 16),
    ];
}

function channel(value: number): number {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
    const [r, g, b] = parseHex(hex);
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(background: string, foreground: string): number {
    const l1 = relativeLuminance(background);
    const l2 = relativeLuminance(foreground);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

export function blendOver(foreground: string, background: string, alpha: number): string {
    const f = parseHex(foreground);
    const b = parseHex(background);
    const out = f.map((value, index) =>
        Math.round(value * alpha + b[index] * (1 - alpha)),
    );
    return `#${out.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

export const DARK_TEXT = '#0A0A14';

export function readableTextColor(background: string): string {
    return contrastRatio(background, '#FFFFFF') >= contrastRatio(background, DARK_TEXT)
        ? '#FFFFFF'
        : DARK_TEXT;
}

export function ensureContrast(
    color: string,
    background: string,
    targetRatio: number,
): string {
    if (contrastRatio(background, color) >= targetRatio) return color;

const toward = relativeLuminance(background) < 0.5 ? '#FFFFFF' : '#000000';
    for (let alpha = 0.02; alpha <= 1; alpha += 0.02) {
        const candidate = blendOver(toward, color, alpha);
        if (contrastRatio(background, candidate) >= targetRatio) return candidate;
    }
    return toward;
}

export function accentTextColor(accent: string): string {
    return readableTextColor(accent);
}

export function withAlpha(color: string, alpha: number): string {
    const normalized = color.replace('#', '').trim();
    const full = normalized.length === 3
        ? normalized.split('').map((c) => c + c).join('')
        : normalized;
    if (full.length !== 6) return color;
    const channel = (value: string): number => parseInt(value, 16);
    const r = channel(full.slice(0, 2));
    const g = channel(full.slice(2, 4));
    const b = channel(full.slice(4, 6));
    const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export interface AccentSurfacePlan {

    text: string;

    muted: string;

    mutedAlpha: number;

    isLightAccent: boolean;
}

export function resolveAccentSurface(accent: string, minRatio = 4.5): AccentSurfacePlan {
    const whiteRatio = contrastRatio(accent, '#FFFFFF');
    const darkRatio = contrastRatio(accent, DARK_TEXT);
    const base = whiteRatio >= darkRatio ? '#FFFFFF' : DARK_TEXT;

for (let alpha = 0.7; alpha <= 1.0001; alpha += 0.02) {
        const value = Math.min(1, Number(alpha.toFixed(2)));
        const rendered = blendOver(base, accent, value);
        if (contrastRatio(accent, rendered) >= minRatio) {
            return {
                text: base,
                muted: withAlpha(base, value),
                mutedAlpha: value,
                isLightAccent: base === DARK_TEXT,
            };
        }
    }

return {
        text: base,
        muted: withAlpha(base, 1),
        mutedAlpha: 1,
        isLightAccent: base === DARK_TEXT,
    };
}

export function neonGlow(color: string, strength: 'soft' | 'strong' = 'strong'): string {
    const blur = strength === 'strong' ? 20 : 12;
    const spread = strength === 'strong' ? 3 : 0;
    return `0 0 ${blur}px ${spread}px ${color}`;
}
