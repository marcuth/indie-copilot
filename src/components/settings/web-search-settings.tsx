import { useState, type FormEvent, type ReactElement } from "react"
import { LuCheck, LuLoader, LuPlugZap } from "react-icons/lu"
import { openUrl } from "@tauri-apps/plugin-opener"

import {
    DEFAULT_FIRECRAWL_BASE_URL,
    getFirecrawlConfig,
    searchWeb,
} from "../../lib/ai/firecrawl"
import { useAiSettings } from "../../contexts/ai-settings-context"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Label } from "../ui/label"

type Status =
    | { kind: "idle" }
    | { kind: "testing" }
    | { kind: "success"; message: string }
    | { kind: "error"; message: string }

export function WebSearchSettings(): ReactElement {
    const { settings, updateSettings } = useAiSettings()
    const [apiKey, setApiKey] = useState(settings.firecrawlApiKey ?? "")
    const [baseUrl, setBaseUrl] = useState(settings.firecrawlBaseUrl ?? "")
    const [status, setStatus] = useState<Status>({ kind: "idle" })

    const draft = { firecrawlApiKey: apiKey, firecrawlBaseUrl: baseUrl }

    const handleSave = (event: FormEvent): void => {
        event.preventDefault()
        const url = baseUrl.trim()
        if (url && !/^https?:\/\//i.test(url)) {
            setStatus({
                kind: "error",
                message: "A URL base deve começar com http:// ou https://.",
            })
            return
        }
        updateSettings({
            firecrawlApiKey: apiKey.trim() || undefined,
            firecrawlBaseUrl: url || undefined,
        })
        setStatus({ kind: "success", message: "Configuração salva." })
    }

    const handleTest = async (): Promise<void> => {
        const config = getFirecrawlConfig(draft)
        if (!config) {
            setStatus({
                kind: "error",
                message:
                    "Informe a chave de API ou a URL da sua própria instância.",
            })
            return
        }
        setStatus({ kind: "testing" })
        try {
            const results = await searchWeb(config, "Firecrawl", 1)
            setStatus({
                kind: "success",
                message:
                    results.length > 0
                        ? "Conexão funcionando."
                        : "O Firecrawl respondeu, mas a busca não trouxe resultados.",
            })
        } catch (error) {
            setStatus({
                kind: "error",
                message:
                    error instanceof Error ? error.message : "Falha no teste.",
            })
        }
    }

    return (
        <>
            <div>
                <h2 className="font-heading text-lg font-bold">Busca na web</h2>
                <p className="text-sm text-muted-foreground">
                    Com o{" "}
                    <button
                        type="button"
                        className="cursor-pointer font-medium text-foreground underline underline-offset-2"
                        onClick={() =>
                            void openUrl("https://www.firecrawl.dev")
                        }
                    >
                        Firecrawl
                    </button>
                    , o Copilot pesquisa concorrentes, preços e mercado e lê
                    páginas durante a conversa. É preciso um modelo com suporte
                    a ferramentas (tool calling).
                </p>
            </div>

            <form
                onSubmit={handleSave}
                className="space-y-4 rounded-xl border border-border/50 bg-card p-6"
            >
                <div className="space-y-1.5">
                    <Label htmlFor="firecrawl-key">Chave de API</Label>
                    <Input
                        id="firecrawl-key"
                        type="password"
                        value={apiKey}
                        onChange={(event) => setApiKey(event.target.value)}
                        placeholder="fc-..."
                        autoComplete="off"
                    />
                    <p className="text-xs text-muted-foreground">
                        Fica salva neste computador e entra nos arquivos de
                        backup. Em uma instância própria sem autenticação, deixe
                        em branco.
                    </p>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="firecrawl-url">URL base</Label>
                    <Input
                        id="firecrawl-url"
                        value={baseUrl}
                        onChange={(event) => setBaseUrl(event.target.value)}
                        placeholder={DEFAULT_FIRECRAWL_BASE_URL}
                        spellCheck={false}
                    />
                    <p className="text-xs text-muted-foreground">
                        Em branco usa a nuvem do Firecrawl. Altere para usar uma
                        instância própria que ofereça a API v2.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit">
                        <LuCheck className="h-4 w-4" />
                        Salvar
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => void handleTest()}
                        disabled={status.kind === "testing"}
                    >
                        {status.kind === "testing" ? (
                            <LuLoader className="h-4 w-4 animate-spin" />
                        ) : (
                            <LuPlugZap className="h-4 w-4" />
                        )}
                        Testar conexão
                    </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                    O teste faz uma busca de verdade e pode consumir créditos.
                </p>

                {(status.kind === "success" || status.kind === "error") && (
                    <p
                        role="status"
                        className={`text-sm ${status.kind === "error" ? "text-red-500" : "text-confirm"}`}
                    >
                        {status.message}
                    </p>
                )}
            </form>

            <p className="text-xs text-muted-foreground">
                As buscas e os endereços são enviados ao Firecrawl. Como o
                modelo monta as buscas a partir do contexto, elas podem conter
                detalhes do seu projeto. Dá para desligar a busca em qualquer
                conversa, pelo botão no campo de mensagem.
            </p>
        </>
    )
}
