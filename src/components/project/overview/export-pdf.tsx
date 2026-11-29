import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { LuCheck, LuFileDown, LuLoader, LuLock } from "react-icons/lu"
import { DEFAULT_BRAND_COLOR } from "@/lib/pdf/colors"
import { brandColorFromLogo } from "@/lib/pdf/images"
import { useState, type ReactElement } from "react"
import { Button } from "@/components/ui/button"
import type { Project } from "@/types"

type Status =
    | { kind: "idle" }
    | { kind: "exporting" }
    | { kind: "saved"; path: string }
    | { kind: "error"; message: string }

interface ExportPdfProps {
    project: Project
    /** Percentual do planejamento: a exportação só é liberada com 100% */
    percentage: number
}

export function ExportPdf({
    project,
    percentage,
}: ExportPdfProps): ReactElement {
    const unlocked = percentage === 100
    const [open, setOpen] = useState(false)
    const [color, setColor] = useState(DEFAULT_BRAND_COLOR)
    const [status, setStatus] = useState<Status>({ kind: "idle" })
    const exporting = status.kind === "exporting"

    const handleOpen = async (): Promise<void> => {
        setStatus({ kind: "idle" })
        setColor(await brandColorFromLogo(project.logo))
        setOpen(true)
    }

    const handleExport = async (): Promise<void> => {
        setStatus({ kind: "exporting" })
        try {
            const { saveProjectPdf } = await import("@/lib/pdf/export-pdf")
            const path = await saveProjectPdf(project, color)
            setStatus(path ? { kind: "saved", path } : { kind: "idle" })
        } catch (error) {
            console.error("Falha ao exportar o PDF", error)
            setStatus({
                kind: "error",
                message: error instanceof Error ? error.message : String(error),
            })
        }
    }

    return (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="min-w-0 flex-1 basis-60 text-xs text-muted-foreground">
                {unlocked
                    ? "Planejamento completo! Exporte um PDF com a marca do seu projeto."
                    : "A exportação em PDF é liberada quando o planejamento chegar a 100%."}
            </p>
            <Button
                size="sm"
                variant={unlocked ? "default" : "outline"}
                disabled={!unlocked}
                onClick={() => void handleOpen()}
            >
                {unlocked ? <LuFileDown /> : <LuLock />}
                Exportar PDF
            </Button>

            <Dialog
                open={open}
                onOpenChange={(next) => !exporting && setOpen(next)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Exportar planejamento em PDF</DialogTitle>
                        <DialogDescription>
                            O documento leva a logo, o nome e a cor do projeto,
                            com todas as etapas do planejamento. Notas e
                            conversas ficam de fora.
                        </DialogDescription>
                    </DialogHeader>

                    <label className="flex items-center gap-3 text-sm">
                        <input
                            type="color"
                            value={color}
                            onChange={(event) => setColor(event.target.value)}
                            disabled={exporting}
                            className="h-10 w-14 cursor-pointer rounded-md border border-border bg-transparent p-1"
                        />
                        <span>
                            Cor da marca
                            <span className="block text-xs text-muted-foreground">
                                {project.logo
                                    ? "Sugerida a partir da logo; ajuste se quiser."
                                    : "Adicione uma logo em Visão Geral para o PDF ficar com a sua cara."}
                            </span>
                        </span>
                    </label>

                    {status.kind === "saved" && (
                        <p
                            role="status"
                            className="flex gap-2 text-sm text-confirm"
                        >
                            <LuCheck className="mt-0.5 size-4 shrink-0" />
                            <span className="min-w-0 [overflow-wrap:anywhere]">
                                PDF salvo em {status.path}
                            </span>
                        </p>
                    )}
                    {status.kind === "error" && (
                        <p role="alert" className="text-sm text-red-500">
                            Não foi possível exportar: {status.message}
                        </p>
                    )}

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setOpen(false)}
                            disabled={exporting}
                        >
                            Fechar
                        </Button>
                        <Button
                            onClick={() => void handleExport()}
                            disabled={exporting}
                        >
                            {exporting ? (
                                <LuLoader className="animate-spin" />
                            ) : (
                                <LuFileDown />
                            )}
                            {exporting ? "Gerando..." : "Salvar PDF"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
