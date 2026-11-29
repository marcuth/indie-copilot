import { McpServer, type CallToolResult } from "@modelcontextprotocol/server"
import type { DatabaseSync } from "node:sqlite"
import { z } from "zod"

import {
    noteToRow,
    rowToNote,
    projectToRow,
    rowToProject,
    DEFAULT_CATEGORIES,
    DEFAULT_NOTE_CATEGORIES,
} from "../../src/lib/db/rows"
import {
    SECTION_KEYS,
    SECTION_SCHEMAS,
    buildSection,
    parseSection,
} from "./sections"
import {
    PLANNING_CATEGORIES,
    getPlanningProgress,
} from "../../src/lib/planning"
import { insert, select, transaction, updateChanged } from "./database"
import type { Project, ProjectNote } from "../../src/types"

// Provedores de IA (que guardam chaves de API), conversas, configurações e logos
// ficam fora do MCP de propósito.

const INSTRUCTIONS = `Servidor do Indie Copilot: o planejamento de produtos de um indie hacker.
- Comece por list_projects e use get_project para ler o planejamento completo antes de opinar ou editar.
- Antes de gravar uma seção, consulte get_planning_schema. update_planning_section mantém os campos de primeiro nível não enviados; listas enviadas substituem a lista inteira.
- Escreva o conteúdo em português do Brasil, a não ser que o usuário peça outro idioma.
- Não invente números, métricas, concorrentes ou fatos; se faltar informação, pergunte.
- Antes de substituir conteúdo já preenchido ou excluir uma nota, confirme com o usuário.`

const sectionKey = z
    .enum(SECTION_KEYS as [string, ...string[]])
    .describe("chave da seção de planejamento")

const projectFields = {
    description: z.string().optional(),
    slogan: z.string().optional(),
    website: z.string().optional(),
    categoryId: z
        .string()
        .optional()
        .describe("id de list_categories; vazio remove"),
    alreadyExists: z
        .boolean()
        .optional()
        .describe("o produto já existe no mercado"),
}

const noteCategoryId = z
    .string()
    .optional()
    .describe("id de categoria de nota, de list_categories; vazio remove")

function reply(result: object): CallToolResult {
    return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result as Record<string, unknown>,
    }
}

function readOnly(title: string) {
    return { title, readOnlyHint: true, openWorldHint: false }
}

/** `destructive` marca o que sobrescreve ou apaga, para o cliente confirmar. */
function writes(title: string, destructive: boolean) {
    return {
        title,
        readOnlyHint: false,
        destructiveHint: destructive,
        openWorldHint: false,
    }
}

function checkCategory(
    categories: { id: string }[],
    id: string | undefined,
): void {
    if (id && !categories.some((category) => category.id === id)) {
        throw new Error(`Categoria desconhecida: ${id}. Veja list_categories.`)
    }
}

function findProject(db: DatabaseSync, id: string): Project {
    const [row] = select(db, "SELECT * FROM projects WHERE id = ?", [id])
    if (!row) throw new Error("Projeto não encontrado. Veja list_projects.")
    return rowToProject(row)
}

function findNote(db: DatabaseSync, id: string): ProjectNote {
    const [row] = select(db, "SELECT * FROM project_notes WHERE id = ?", [id])
    if (!row) throw new Error("Nota não encontrada. Veja list_notes.")
    return rowToNote(row)
}

function progressOf(project: Project) {
    const progress = getPlanningProgress(project)
    return {
        completed: progress.completed,
        total: progress.total,
        percentage: progress.percentage,
    }
}

function basics(project: Project) {
    return {
        id: project.id,
        name: project.name,
        slogan: project.slogan,
        description: project.description,
        website: project.website,
        alreadyExists: project.alreadyExists,
        categoryId: project.categoryId,
        category: project.category?.name,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
    }
}

function details(project: Project) {
    return {
        ...basics(project),
        progress: progressOf(project),
        planning: PLANNING_CATEGORIES.flatMap((category) =>
            category.sections.map((section) => ({
                section: section.key,
                label: section.label,
                stage: category.label,
                content: parseSection(project[section.key]),
            })),
        ),
    }
}

/** Aplica os campos informados; texto vazio limpa o campo. */
function applyFields(
    project: Project,
    fields: Partial<Record<keyof typeof projectFields, string | boolean>>,
): void {
    for (const key of [
        "description",
        "slogan",
        "website",
        "categoryId",
    ] as const) {
        const value = fields[key]
        if (typeof value === "string") project[key] = value.trim() || undefined
    }
    if (typeof fields.alreadyExists === "boolean") {
        project.alreadyExists = fields.alreadyExists
    }
}

export function createServer(db: DatabaseSync, version: string): McpServer {
    const server = new McpServer(
        { name: "indie-copilot", title: "Indie Copilot", version },
        { instructions: INSTRUCTIONS },
    )

    server.registerTool(
        "list_projects",
        {
            description: "Lista os projetos com o progresso do planejamento.",
            inputSchema: z.object({}),
            annotations: readOnly("Listar projetos"),
        },
        () =>
            reply({
                projects: select(
                    db,
                    "SELECT * FROM projects ORDER BY created_at",
                )
                    .map(rowToProject)
                    .map((project) => ({
                        ...basics(project),
                        progress: progressOf(project),
                    })),
            }),
    )

    server.registerTool(
        "get_project",
        {
            description:
                "Retorna um projeto com o conteúdo de todas as seções de planejamento (null = não preenchida).",
            inputSchema: z.object({ projectId: z.string() }),
            annotations: readOnly("Ver projeto"),
        },
        ({ projectId }) => reply(details(findProject(db, projectId))),
    )

    server.registerTool(
        "get_planning_schema",
        {
            description: "Retorna o JSON Schema de uma seção de planejamento.",
            inputSchema: z.object({ section: sectionKey }),
            annotations: readOnly("Ver formato da seção"),
        },
        ({ section }) =>
            reply({
                section,
                schema: z.toJSONSchema(
                    SECTION_SCHEMAS[section as keyof typeof SECTION_SCHEMAS],
                    { io: "input" },
                ),
            }),
    )

    server.registerTool(
        "list_categories",
        {
            description: "Lista as categorias de projeto e de nota.",
            inputSchema: z.object({}),
            annotations: readOnly("Listar categorias"),
        },
        () =>
            reply({
                projectCategories: DEFAULT_CATEGORIES,
                noteCategories: DEFAULT_NOTE_CATEGORIES,
            }),
    )

    server.registerTool(
        "create_project",
        {
            description: "Cria um projeto.",
            inputSchema: z.object({
                name: z.string().trim().min(1, "Dê um nome ao projeto"),
                ...projectFields,
            }),
            annotations: writes("Criar projeto", false),
        },
        ({ name, ...fields }) => {
            checkCategory(DEFAULT_CATEGORIES, fields.categoryId)
            const timestamp = new Date().toISOString()
            const project: Project = {
                id: crypto.randomUUID(),
                name,
                alreadyExists: false,
                createdAt: timestamp,
                updatedAt: timestamp,
            }
            applyFields(project, fields)
            insert(db, "projects", projectToRow(project))
            return reply(details(findProject(db, project.id)))
        },
    )

    server.registerTool(
        "update_project",
        {
            description:
                "Edita os dados básicos informados de um projeto (não as seções de planejamento). Texto vazio limpa o campo.",
            inputSchema: z.object({
                projectId: z.string(),
                name: z.string().trim().min(1).optional(),
                ...projectFields,
            }),
            annotations: writes("Editar projeto", true),
        },
        ({ projectId, name, ...fields }) => {
            checkCategory(DEFAULT_CATEGORIES, fields.categoryId)
            transaction(db, () => {
                const project = findProject(db, projectId)
                const before = projectToRow(project)
                if (name) project.name = name
                applyFields(project, fields)
                project.updatedAt = new Date().toISOString()
                updateChanged(db, "projects", before, projectToRow(project))
            })
            return reply(details(findProject(db, projectId)))
        },
    )

    server.registerTool(
        "update_planning_section",
        {
            description:
                "Grava uma seção de planejamento. Os campos de primeiro nível enviados substituem os atuais e os demais são mantidos; com replace: true a seção inteira é substituída.",
            inputSchema: z.object({
                projectId: z.string(),
                section: sectionKey,
                data: z
                    .record(z.string(), z.unknown())
                    .describe(
                        "campos da seção, no formato de get_planning_schema",
                    ),
                replace: z.boolean().optional(),
            }),
            annotations: writes("Editar planejamento", true),
        },
        ({ projectId, section, data, replace }) => {
            const key = section as keyof typeof SECTION_SCHEMAS
            const content = transaction(db, () => {
                const project = findProject(db, projectId)
                const before = projectToRow(project)
                project[key] = buildSection(
                    key,
                    project[key],
                    data,
                    replace ?? false,
                )
                project.updatedAt = new Date().toISOString()
                updateChanged(db, "projects", before, projectToRow(project))
                return parseSection(project[key])
            })
            return reply({
                projectId,
                section,
                content,
                progress: progressOf(findProject(db, projectId)),
            })
        },
    )

    server.registerTool(
        "list_notes",
        {
            description:
                "Lista as notas de um projeto, da mais antiga para a mais nova.",
            inputSchema: z.object({ projectId: z.string() }),
            annotations: readOnly("Listar notas"),
        },
        ({ projectId }) => {
            findProject(db, projectId)
            return reply({
                notes: select(
                    db,
                    "SELECT * FROM project_notes WHERE project_id = ? ORDER BY created_at",
                    [projectId],
                ).map(rowToNote),
            })
        },
    )

    server.registerTool(
        "create_note",
        {
            description: "Adiciona uma nota (Markdown) a um projeto.",
            inputSchema: z.object({
                projectId: z.string(),
                content: z.string().trim().min(1, "A nota está vazia"),
                categoryId: noteCategoryId,
            }),
            annotations: writes("Criar nota", false),
        },
        ({ projectId, content, categoryId }) => {
            checkCategory(DEFAULT_NOTE_CATEGORIES, categoryId)
            findProject(db, projectId)
            const timestamp = new Date().toISOString()
            const note: ProjectNote = {
                id: crypto.randomUUID(),
                projectId,
                content,
                categoryId: categoryId || undefined,
                createdAt: timestamp,
                updatedAt: timestamp,
            }
            insert(db, "project_notes", noteToRow(note))
            return reply(findNote(db, note.id))
        },
    )

    server.registerTool(
        "update_note",
        {
            description: "Edita o texto ou a categoria de uma nota.",
            inputSchema: z.object({
                noteId: z.string(),
                content: z.string().trim().min(1).optional(),
                categoryId: noteCategoryId,
            }),
            annotations: writes("Editar nota", true),
        },
        ({ noteId, content, categoryId }) => {
            checkCategory(DEFAULT_NOTE_CATEGORIES, categoryId)
            transaction(db, () => {
                const note = findNote(db, noteId)
                const before = noteToRow(note)
                if (content) note.content = content
                if (categoryId !== undefined) {
                    note.categoryId = categoryId || undefined
                }
                note.updatedAt = new Date().toISOString()
                updateChanged(db, "project_notes", before, noteToRow(note))
            })
            return reply(findNote(db, noteId))
        },
    )

    server.registerTool(
        "delete_note",
        {
            description: "Exclui uma nota. Não dá para desfazer.",
            inputSchema: z.object({ noteId: z.string() }),
            annotations: writes("Excluir nota", true),
        },
        ({ noteId }) => {
            const note = findNote(db, noteId)
            db.prepare("DELETE FROM project_notes WHERE id = ?").run(noteId)
            return reply({ deleted: note })
        },
    )

    return server
}
