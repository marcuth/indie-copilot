import type { ChatCompletionFunctionTool } from "openai/resources/chat/completions"

import { readWebPage, searchWeb, type FirecrawlConfig } from "./firecrawl"

export const WEB_TOOLS: ChatCompletionFunctionTool[] = [
    {
        type: "function",
        function: {
            name: "web_search",
            description:
                "Busca na web. Retorna título, endereço e resumo dos resultados. Use para informações atuais ou externas ao projeto: concorrentes, preços, mercado, tendências.",
            parameters: {
                type: "object",
                properties: {
                    query: { type: "string", description: "Termos da busca" },
                },
                required: ["query"],
                additionalProperties: false,
            },
        },
    },
    {
        type: "function",
        function: {
            name: "read_web_page",
            description:
                "Lê o conteúdo de uma página em Markdown. Use quando o resumo da busca não bastar ou quando o usuário informar um endereço.",
            parameters: {
                type: "object",
                properties: {
                    url: { type: "string", description: "Endereço completo" },
                },
                required: ["url"],
                additionalProperties: false,
            },
        },
    },
]

function parseArguments(raw: string): Record<string, unknown> {
    try {
        const value: unknown = JSON.parse(raw || "{}")
        return typeof value === "object" && value !== null
            ? (value as Record<string, unknown>)
            : {}
    } catch {
        return {}
    }
}

export interface WebToolCall {
    /** Frase mostrada no chat enquanto a ferramenta roda */
    activity: string
    /** Resultado devolvido ao modelo; erros também voltam como texto */
    run: () => Promise<string>
}

export function prepareWebTool(
    config: FirecrawlConfig,
    name: string,
    rawArguments: string,
): WebToolCall {
    const args = parseArguments(rawArguments)
    const query = typeof args.query === "string" ? args.query.trim() : ""
    const url = typeof args.url === "string" ? args.url.trim() : ""

    const guard = async (action: () => Promise<unknown>): Promise<string> => {
        try {
            return JSON.stringify(await action())
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            })
        }
    }

    if (name === "web_search" && query) {
        return {
            activity: `Buscando na web: ${query}`,
            run: () =>
                guard(async () => ({
                    results: await searchWeb(config, query),
                })),
        }
    }

    if (name === "read_web_page" && url) {
        return {
            activity: `Lendo a página: ${url}`,
            run: () => guard(() => readWebPage(config, url)),
        }
    }

    return {
        activity: "Consultando a web",
        run: async () =>
            JSON.stringify({
                error: `Chamada inválida da ferramenta ${name}.`,
            }),
    }
}
