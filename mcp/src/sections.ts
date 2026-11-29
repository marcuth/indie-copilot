import { z } from "zod"

import {
    swotSchema,
    teamSchema,
    risksSchema,
    roadmapSchema,
    marketingSchema,
    financialsSchema,
    competitionSchema,
    businessModelSchema,
    infrastructureSchema,
    targetAudienceSchema,
    userAcquisitionSchema,
    problemSolutionSchema,
} from "../../src/schemas/planning"
import type { AcquisitionChannel, ValidationStrategy } from "../../src/types"
import type { PlanningFieldKey } from "../../src/lib/planning"

// A UI só mostra os valores que conhece; os schemas do app aceitam qualquer
// string, então aqui eles são restritos. `Record` obriga a lista a ser completa.
const VALIDATION_STRATEGIES: Record<ValidationStrategy, true> = {
    "landing-page": true,
    "cold-email": true,
    "whatsapp-group": true,
    "market-research": true,
    "user-interviews": true,
    "simple-mvp": true,
    prototype: true,
    "a-b-testing": true,
    "online-community": true,
    "social-media": true,
}

const ACQUISITION_CHANNELS: Record<AcquisitionChannel, true> = {
    seo: true,
    "google-ads": true,
    "meta-ads": true,
    linkedin: true,
    youtube: true,
    tiktok: true,
    "twitter-x": true,
    "email-marketing": true,
    influencers: true,
    partnerships: true,
    referrals: true,
    events: true,
    communities: true,
    "cold-outreach": true,
    "content-marketing": true,
    podcast: true,
}

function listOf(values: Record<string, true>) {
    return z.array(z.enum(Object.keys(values))).default([])
}

export const SECTION_SCHEMAS: Record<PlanningFieldKey, z.ZodObject> = {
    problemSolution: problemSolutionSchema,
    targetAudience: targetAudienceSchema,
    competition: competitionSchema,
    swot: swotSchema,
    businessModel: businessModelSchema,
    financials: financialsSchema,
    risks: risksSchema,
    userAcquisition: userAcquisitionSchema.extend({
        validationStrategies: listOf(VALIDATION_STRATEGIES),
        acquisitionChannels: listOf(ACQUISITION_CHANNELS),
    }),
    marketing: marketingSchema,
    roadmap: roadmapSchema,
    team: teamSchema,
    infrastructure: infrastructureSchema,
}

export const SECTION_KEYS = Object.keys(SECTION_SCHEMAS) as PlanningFieldKey[]

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** O Zod descarta chaves desconhecidas em silêncio; aqui elas viram erro. */
function unknownKeys(input: unknown, parsed: unknown, path: string): string[] {
    if (Array.isArray(input) && Array.isArray(parsed)) {
        return input.flatMap((item, index) =>
            unknownKeys(item, parsed[index], `${path}${index}.`),
        )
    }
    if (!isObject(input) || !isObject(parsed)) return []

    return Object.keys(input).flatMap((key) =>
        Object.hasOwn(parsed, key)
            ? unknownKeys(input[key], parsed[key], `${path}${key}.`)
            : [`${path}${key}`],
    )
}

/** Conteúdo salvo de uma seção: objeto, texto legado ou null se vazia. */
export function parseSection(
    raw: string | undefined,
): Record<string, unknown> | string | null {
    if (!raw?.trim()) return null
    try {
        const value: unknown = JSON.parse(raw)
        return isObject(value) ? value : raw
    } catch {
        return raw
    }
}

/**
 * Valida e serializa o novo conteúdo de uma seção. Sem `replace`, os campos de
 * primeiro nível informados são aplicados sobre o que já existe.
 */
export function buildSection(
    section: PlanningFieldKey,
    current: string | undefined,
    data: Record<string, unknown>,
    replace: boolean,
): string {
    const existing = replace ? null : parseSection(current)
    if (typeof existing === "string") {
        throw new Error(
            "Esta seção tem texto em formato antigo. Para substituí-lo, envie replace: true com a seção completa (confirme com o usuário antes).",
        )
    }

    const result = SECTION_SCHEMAS[section].safeParse({ ...existing, ...data })
    if (!result.success) {
        throw new Error(
            `Dados inválidos para a seção ${section} (veja get_planning_schema):\n${z.prettifyError(result.error)}`,
        )
    }

    const unknown = unknownKeys(data, result.data, "")
    if (unknown.length > 0) {
        throw new Error(
            `Campos desconhecidos na seção ${section}: ${unknown.join(", ")}. Veja get_planning_schema.`,
        )
    }

    return JSON.stringify(result.data)
}
