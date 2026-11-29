// Carregado só na hora de exportar: o gerador de PDF e as fontes são grandes.
import serifBlack from "@fontsource/merriweather/files/merriweather-latin-900-normal.woff?url"
import serifBold from "@fontsource/merriweather/files/merriweather-latin-700-normal.woff?url"
import sansRegular from "@fontsource/nunito-sans/files/nunito-sans-latin-400-normal.woff?url"
import sansItalic from "@fontsource/nunito-sans/files/nunito-sans-latin-400-italic.woff?url"
import sansHeavy from "@fontsource/nunito-sans/files/nunito-sans-latin-800-normal.woff?url"
import sansBold from "@fontsource/nunito-sans/files/nunito-sans-latin-700-normal.woff?url"
import { save } from "@tauri-apps/plugin-dialog"
import { Font, pdf } from "@react-pdf/renderer"
import { invoke } from "@tauri-apps/api/core"

import { ProjectDocument } from "./project-document"
import type { Project } from "../../types"
import { buildPalette } from "./colors"
import { SANS, SERIF } from "./styles"
import { splitWord } from "./text"
import { toPng } from "./images"

Font.register({
    family: SANS,
    fonts: [
        { src: sansRegular, fontWeight: 400 },
        { src: sansItalic, fontWeight: 400, fontStyle: "italic" },
        { src: sansBold, fontWeight: 700 },
        { src: sansHeavy, fontWeight: 800 },
    ],
})
Font.register({
    family: SERIF,
    fonts: [
        { src: serifBold, fontWeight: 700 },
        { src: serifBlack, fontWeight: 900 },
    ],
})
Font.registerHyphenationCallback(splitWord)

function fileName(project: Project): string {
    const slug = project.name
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
    return `${slug || "projeto"}-plano.pdf`
}

export async function renderProjectPdf(
    project: Project,
    brandColor: string,
): Promise<Blob> {
    const [projectLogo, appLogo] = await Promise.all([
        project.logo ? toPng(project.logo) : undefined,
        toPng("/logo.svg"),
    ])

    return pdf(
        <ProjectDocument
            project={project}
            palette={buildPalette(brandColor)}
            projectLogo={projectLogo}
            appLogo={appLogo}
            generatedAt={new Date()}
        />,
    ).toBlob()
}

/**
 * Pergunta onde salvar e grava o PDF.
 *
 * @returns o caminho salvo, ou null se o usuário cancelou.
 */
export async function saveProjectPdf(
    project: Project,
    brandColor: string,
): Promise<string | null> {
    const chosen = await save({
        title: "Exportar planejamento em PDF",
        defaultPath: fileName(project),
        filters: [{ name: "PDF", extensions: ["pdf"] }],
    })
    if (!chosen) return null

    const path = /\.pdf$/i.test(chosen) ? chosen : `${chosen}.pdf`
    const blob = await renderProjectPdf(project, brandColor)

    await invoke("save_pdf_file", {
        path,
        contents: Array.from(new Uint8Array(await blob.arrayBuffer())),
    })

    return path
}
