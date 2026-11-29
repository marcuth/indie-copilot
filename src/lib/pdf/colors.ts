// Cores do PDF, derivadas da cor da marca do projeto.

export const DEFAULT_BRAND_COLOR = "#334155"

type Rgb = [number, number, number]

function toRgb(hex: string): Rgb {
    const value = parseInt(hex.slice(1), 16)
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function toHex(rgb: Rgb): string {
    return `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`
}

/** Mistura `hex` com `other`; amount = 0 devolve hex, 1 devolve other. */
function mix(hex: string, other: string, amount: number): string {
    const from = toRgb(hex)
    const to = toRgb(other)
    return toHex(from.map((c, i) => c + (to[i] - c) * amount) as Rgb)
}

function luminance(hex: string): number {
    const [r, g, b] = toRgb(hex).map((channel) => {
        const c = channel / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (high + 0.05) / (low + 0.05)
}

export interface BrandPalette {
    /** A cor da marca, para áreas preenchidas */
    accent: string
    /** Texto sobre a cor da marca */
    onAccent: string
    /** Versão legível da marca para textos em fundo branco */
    ink: string
    /** Fundo suave de cartões */
    soft: string
}

export function buildPalette(accent: string): BrandPalette {
    const dark = "#14161a"
    const onAccent =
        contrast(accent, "#ffffff") >= contrast(accent, dark) ? "#ffffff" : dark

    // marcas claras (amarelo, verde-limão) somem como texto em fundo branco
    let ink = accent
    for (let step = 1; contrast(ink, "#ffffff") < 4.5 && step <= 10; step++) {
        ink = mix(accent, "#000000", step / 10)
    }

    return { accent, onAccent, ink, soft: mix(accent, "#ffffff", 0.93) }
}

/**
 * Escolhe a cor mais marcante entre os pixels (RGBA): ignora transparência,
 * branco, preto e cinzas e dá mais peso às cores saturadas.
 *
 * @returns null quando a imagem não tem nenhuma cor (logo monocromática).
 */
export function dominantColor(pixels: Uint8ClampedArray): string | null {
    const buckets = new Map<
        number,
        { score: number; sum: Rgb; count: number }
    >()

    for (let i = 0; i < pixels.length; i += 4) {
        const [r, g, b, a] = pixels.subarray(i, i + 4)
        const max = Math.max(r, g, b)
        const saturation = max === 0 ? 0 : (max - Math.min(r, g, b)) / max
        if (a < 200 || saturation < 0.25 || max < 50) continue

        // 4 bits por canal agrupam tons quase iguais
        const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
        const bucket = buckets.get(key) ?? {
            score: 0,
            sum: [0, 0, 0] as Rgb,
            count: 0,
        }
        bucket.score += saturation
        bucket.count += 1
        bucket.sum = [bucket.sum[0] + r, bucket.sum[1] + g, bucket.sum[2] + b]
        buckets.set(key, bucket)
    }

    const best = [...buckets.values()].sort((a, b) => b.score - a.score)[0]
    return best ? toHex(best.sum.map((c) => c / best.count) as Rgb) : null
}
