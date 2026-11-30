// Cliente da API v2 do Firecrawl (nuvem ou instância própria).

export const DEFAULT_FIRECRAWL_BASE_URL = "https://api.firecrawl.dev"

const SEARCH_LIMIT = 5
/** Evita que uma única página estoure o contexto do modelo. */
const MAX_PAGE_CHARS = 15_000
const TIMEOUT_MS = 60_000

export interface FirecrawlConfig {
    baseUrl: string
    apiKey?: string
}

export interface FirecrawlSearchResult {
    title: string
    url: string
    description: string
}

export interface FirecrawlPage {
    title: string
    url: string
    content: string
    truncated: boolean
}

/** Aceita a URL com ou sem barra final e com ou sem o sufixo /v2. */
export function normalizeFirecrawlBaseUrl(value: string | undefined): string {
    const url = (value ?? "").trim().replace(/\/+$/, "").replace(/\/v2$/, "")
    return url || DEFAULT_FIRECRAWL_BASE_URL
}

/**
 * A nuvem exige chave; uma instância própria pode dispensá-la.
 *
 * @returns null quando a busca na web ainda não foi configurada.
 */
export function getFirecrawlConfig(settings: {
    firecrawlBaseUrl?: string
    firecrawlApiKey?: string
}): FirecrawlConfig | null {
    const baseUrl = normalizeFirecrawlBaseUrl(settings.firecrawlBaseUrl)
    const apiKey = settings.firecrawlApiKey?.trim() || undefined
    if (!apiKey && baseUrl === DEFAULT_FIRECRAWL_BASE_URL) return null
    return { baseUrl, apiKey }
}

function describeStatus(status: number, detail: string): string {
    if (status === 401 || status === 403)
        return "O Firecrawl recusou a chave de API."
    if (status === 402) return "Os créditos do Firecrawl acabaram."
    if (status === 429)
        return "Limite de requisições do Firecrawl atingido. Tente novamente em instantes."
    return `O Firecrawl respondeu com erro ${status}${detail ? `: ${detail}` : "."}`
}

function asRecord(value: unknown): Record<string, unknown> {
    return typeof value === "object" && value !== null
        ? (value as Record<string, unknown>)
        : {}
}

function asText(value: unknown): string {
    return typeof value === "string" ? value : ""
}

async function request(
    config: FirecrawlConfig,
    endpoint: "search" | "scrape",
    body: object,
): Promise<Record<string, unknown>> {
    let response: Response
    try {
        response = await fetch(`${config.baseUrl}/v2/${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...(config.apiKey
                    ? { Authorization: `Bearer ${config.apiKey}` }
                    : {}),
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
    } catch {
        throw new Error(
            `Não foi possível acessar o Firecrawl em ${config.baseUrl}.`,
        )
    }

    const payload = asRecord(await response.json().catch(() => null))

    if (!response.ok || payload.success === false) {
        throw new Error(describeStatus(response.status, asText(payload.error)))
    }
    if (payload.success !== true) {
        throw new Error(
            `Resposta inesperada de ${config.baseUrl}. Confira se a URL base é de uma API do Firecrawl com suporte à v2.`,
        )
    }

    return asRecord(payload.data)
}

export async function searchWeb(
    config: FirecrawlConfig,
    query: string,
    limit = SEARCH_LIMIT,
): Promise<FirecrawlSearchResult[]> {
    const data = await request(config, "search", {
        query: query.slice(0, 500),
        limit,
    })

    return (Array.isArray(data.web) ? data.web : []).map((item) => {
        const result = asRecord(item)
        return {
            title: asText(result.title),
            url: asText(result.url),
            description: asText(result.description),
        }
    })
}

export async function readWebPage(
    config: FirecrawlConfig,
    url: string,
): Promise<FirecrawlPage> {
    if (!/^https?:\/\//i.test(url)) {
        throw new Error("Só é possível ler endereços http ou https.")
    }

    const data = await request(config, "scrape", {
        url,
        formats: ["markdown"],
        onlyMainContent: true,
    })
    const content = asText(data.markdown)
    const metadata = asRecord(data.metadata)

    return {
        title: asText(metadata.title),
        url: asText(metadata.sourceURL) || url,
        content: content.slice(0, MAX_PAGE_CHARS),
        truncated: content.length > MAX_PAGE_CHARS,
    }
}
