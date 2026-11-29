import { LuCheck, LuCopy, LuExternalLink } from "react-icons/lu"
import { openUrl } from "@tauri-apps/plugin-opener"
import { useState, type ReactElement } from "react"

import { Button } from "../ui/button"
import { Input } from "../ui/input"

const SERVER_NAME = "indie-copilot"
const FILE_NAME = "indie-copilot-mcp.mjs"
const RELEASES_URL = "https://github.com/marcuth/indie-copilot/releases"

const EXAMPLE_PATH = navigator.userAgent.includes("Windows")
    ? `C:\\caminho\\para\\${FILE_NAME}`
    : `/caminho/para/${FILE_NAME}`

function Snippet({
    title,
    text,
}: {
    title: string
    text: string
}): ReactElement {
    const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")

    const handleCopy = async (): Promise<void> => {
        try {
            await navigator.clipboard.writeText(text)
            setStatus("copied")
        } catch (error) {
            console.error("Falha ao copiar", error)
            setStatus("failed")
        }
        setTimeout(() => setStatus("idle"), 2000)
    }

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium">{title}</p>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => void handleCopy()}
                    aria-label={`Copiar: ${title}`}
                >
                    {status === "copied" ? (
                        <LuCheck className="mr-1.5 h-3.5 w-3.5" />
                    ) : (
                        <LuCopy className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    {status === "copied"
                        ? "Copiado"
                        : status === "failed"
                          ? "Não foi possível copiar"
                          : "Copiar"}
                </Button>
            </div>
            <pre className="select-text overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed">
                <code>{text}</code>
            </pre>
        </div>
    )
}

export function McpSettings(): ReactElement {
    const [path, setPath] = useState("")
    // "Copiar como caminho" do Windows traz aspas junto
    const serverPath = path.trim().replace(/^"(.*)"$/, "$1") || EXAMPLE_PATH

    const command = `claude mcp add --scope user ${SERVER_NAME} -- node "${serverPath}"`
    const json = JSON.stringify(
        {
            mcpServers: {
                [SERVER_NAME]: { command: "node", args: [serverPath] },
            },
        },
        null,
        4,
    )

    return (
        <>
            <div>
                <h2 className="font-heading text-lg font-bold">
                    Agentes de IA (MCP)
                </h2>
                <p className="text-sm text-muted-foreground">
                    Conecte o Claude Code, o Claude Desktop, o Cursor ou outro
                    cliente MCP para que o assistente leia seus projetos,
                    preencha e revise o planejamento e cuide das notas. Com o
                    app aberto, as mudanças aparecem em instantes.
                </p>
            </div>

            <div className="space-y-2 rounded-xl border border-border/50 bg-card p-6 text-xs text-muted-foreground">
                <h3 className="text-sm font-semibold text-foreground">
                    Antes de conectar
                </h3>
                <p>
                    O que o assistente ler (projetos e notas) é enviado ao
                    modelo que ele usa. Chaves de API, conversas do chat,
                    configurações e logos não são acessíveis, e projetos só
                    podem ser excluídos aqui no app.
                </p>
                <p>
                    Se você estiver editando uma seção enquanto o assistente
                    grava nela, ao salvar vale a sua versão.
                </p>
            </div>

            <div className="space-y-4 rounded-xl border border-border/50 bg-card p-6">
                <div>
                    <h3 className="text-sm font-semibold">
                        1. Baixe o servidor
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Ele é um arquivo separado do app: {FILE_NAME}, na página
                        de Releases. Precisa do Node.js 22.13 ou mais novo
                        instalado. Ao atualizar o app, baixe também a versão
                        nova do servidor.
                    </p>
                </div>
                <Button
                    variant="outline"
                    onClick={() => void openUrl(RELEASES_URL)}
                >
                    <LuExternalLink className="mr-2 h-4 w-4" />
                    Abrir página de Releases
                </Button>
            </div>

            <div className="space-y-4 rounded-xl border border-border/50 bg-card p-6">
                <div>
                    <h3 className="text-sm font-semibold">
                        2. Registre no seu cliente
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Informe onde você salvou o arquivo e copie a opção do
                        seu cliente.
                    </p>
                </div>
                <div className="space-y-1.5">
                    <label htmlFor="mcp-path" className="text-xs font-medium">
                        Caminho completo do arquivo
                    </label>
                    <Input
                        id="mcp-path"
                        value={path}
                        onChange={(event) => setPath(event.target.value)}
                        placeholder={EXAMPLE_PATH}
                        spellCheck={false}
                        // no tema escuro, --input é igual à cor do card
                        className="border-border bg-background dark:bg-background"
                    />
                </div>
                <Snippet title="Claude Code (no terminal)" text={command} />
                <Snippet
                    title="Claude Desktop, Cursor e outros (arquivo JSON)"
                    text={json}
                />
            </div>
        </>
    )
}
