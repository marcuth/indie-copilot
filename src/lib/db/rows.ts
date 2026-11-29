// Mapeamento entre linhas do SQLite e os objetos do app. Não depende do Tauri:
// o servidor MCP (mcp/) usa o mesmo código.
import type {
    AiProvider,
    Project,
    ProjectCategory,
    ChatSession,
    ChatMessage,
    ProjectNote,
    ProjectNoteCategory,
} from "../../types"
import type { SqlRow, SqlValue } from "./sqlite"

export function text(value: unknown): string | undefined {
    return typeof value === "string" ? value : undefined
}

export function requiredText(value: unknown): string {
    return typeof value === "string" ? value : ""
}

function optional(value: string | undefined): string | null {
    return value ?? null
}

export const DEFAULT_CATEGORIES: ProjectCategory[] = [
    { id: "ia", name: "IA", slug: "ia" },
    { id: "finances", name: "Finanças", slug: "finances" },
    { id: "productivity", name: "Produtividade", slug: "productivity" },
    { id: "marketing", name: "Marketing", slug: "marketing" },
    { id: "developers", name: "Desenvolvedores", slug: "developers" },
    { id: "security", name: "Segurança", slug: "security" },
    { id: "data", name: "Dados", slug: "data" },
    { id: "ecommerce", name: "Ecommerce", slug: "ecommerce" },
    { id: "sustainability", name: "Sustentabilidade", slug: "sustainability" },
    { id: "trips", name: "Viagens", slug: "trips" },
    { id: "relationship", name: "Relacionamento", slug: "relationship" },
    { id: "family", name: "Família", slug: "family" },
    { id: "management", name: "Gestão", slug: "management" },
    { id: "other", name: "Outro", slug: "other" },
    { id: "education", name: "Educação", slug: "education" },
    { id: "health", name: "Saúde", slug: "health" },
    { id: "wellbeing", name: "Bem-estar", slug: "wellbeing" },
    { id: "hr", name: "RH", slug: "hr" },
    { id: "sales", name: "Vendas", slug: "sales" },
    {
        id: "customer-support",
        name: "Atendimento ao Cliente",
        slug: "customer-support",
    },
    { id: "automation", name: "Automação", slug: "automation" },
    { id: "integrations", name: "Integrações", slug: "integrations" },
    { id: "apis", name: "APIs", slug: "apis" },
    { id: "no-code", name: "No-code / Low-code", slug: "no-code" },
    { id: "analytics", name: "Analytics", slug: "analytics" },
    { id: "monitoring", name: "Monitoramento", slug: "monitoring" },
    { id: "infrastructure", name: "Infraestrutura", slug: "infrastructure" },
    { id: "cloud", name: "Cloud", slug: "cloud" },
    { id: "documentation", name: "Documentação", slug: "documentation" },
    { id: "communication", name: "Comunicação", slug: "communication" },
    { id: "social-media", name: "Redes Sociais", slug: "social-media" },
    { id: "content", name: "Conteúdo", slug: "content" },
    { id: "seo", name: "SEO", slug: "seo" },
    { id: "legal", name: "Jurídico", slug: "legal" },
    { id: "real-estate", name: "Imobiliário", slug: "real-estate" },
    { id: "logistics", name: "Logística", slug: "logistics" },
    { id: "events", name: "Eventos", slug: "events" },
    { id: "subscriptions", name: "Assinaturas", slug: "subscriptions" },
    { id: "payments", name: "Pagamentos", slug: "payments" },
    { id: "community", name: "Comunidade", slug: "community" },
    { id: "gamification", name: "Gamificação", slug: "gamification" },
    { id: "feedback", name: "Pesquisa e Feedback", slug: "feedback" },
]

export const DEFAULT_NOTE_CATEGORIES: ProjectNoteCategory[] = [
    { id: "future-ideas", name: "Ideias Futuras", slug: "future-ideas" },
    {
        id: "random-thoughts",
        name: "Pensamentos Aleatórios",
        slug: "random-thoughts",
    },
    { id: "inspirations", name: "Inspirações", slug: "inspirations" },
    { id: "references", name: "Referências", slug: "references" },
    { id: "comments", name: "Comentários", slug: "comments" },
]

export function resolveCategory(
    categories: ProjectCategory[],
    categoryId?: string,
): ProjectCategory | undefined {
    if (!categoryId) return undefined
    return categories.find((c) => c.id === categoryId || c.slug === categoryId)
}

export function resolveNoteCategory(
    categories: ProjectNoteCategory[],
    categoryId?: string,
): ProjectNoteCategory | undefined {
    if (!categoryId) return undefined
    return categories.find((c) => c.id === categoryId || c.slug === categoryId)
}

// ─── Mapeamento linha <-> objeto ──────────────────────────────────────────────

export const PLANNING_COLUMNS = [
    ["problemSolution", "problem_solution"],
    ["targetAudience", "target_audience"],
    ["businessModel", "business_model"],
    ["userAcquisition", "user_acquisition"],
    ["marketing", "marketing"],
    ["competition", "competition"],
    ["team", "team"],
    ["roadmap", "roadmap"],
    ["infrastructure", "infrastructure"],
    ["risks", "risks"],
    ["swot", "swot"],
    ["financials", "financials"],
] as const

export function projectToRow(project: Project): Record<string, SqlValue> {
    const row: Record<string, SqlValue> = {
        id: project.id,
        name: project.name,
        description: optional(project.description),
        website: optional(project.website),
        slogan: optional(project.slogan),
        already_exists: project.alreadyExists ? 1 : 0,
        logo: optional(project.logo),
        category_id: optional(project.categoryId),
        created_at: project.createdAt,
        updated_at: project.updatedAt,
    }

    for (const [field, column] of PLANNING_COLUMNS) {
        row[column] = optional(project[field])
    }

    return row
}

export function rowToProject(row: SqlRow): Project {
    const categoryId = text(row.category_id)

    const project: Project = {
        id: requiredText(row.id),
        name: requiredText(row.name),
        description: text(row.description),
        website: text(row.website),
        slogan: text(row.slogan),
        alreadyExists: Number(row.already_exists) === 1,
        logo: text(row.logo),
        categoryId,
        category: resolveCategory(DEFAULT_CATEGORIES, categoryId),
        createdAt: requiredText(row.created_at),
        updatedAt: requiredText(row.updated_at),
    }

    for (const [field, column] of PLANNING_COLUMNS) {
        project[field] = text(row[column])
    }

    return project
}

export function providerToRow(provider: AiProvider): Record<string, SqlValue> {
    return {
        id: provider.id,
        name: provider.name,
        base_url: provider.baseUrl,
        api_key: optional(provider.apiKey),
        default_model: provider.defaultModel,
        is_default: provider.isDefault ? 1 : 0,
        created_at: provider.createdAt,
        updated_at: provider.updatedAt,
    }
}

export function rowToProvider(row: SqlRow): AiProvider {
    return {
        id: requiredText(row.id),
        name: requiredText(row.name),
        baseUrl: requiredText(row.base_url),
        apiKey: text(row.api_key),
        defaultModel: requiredText(row.default_model),
        isDefault: Number(row.is_default) === 1,
        createdAt: requiredText(row.created_at),
        updatedAt: requiredText(row.updated_at),
    }
}

export function sessionToRow(session: ChatSession): Record<string, SqlValue> {
    return {
        id: session.id,
        project_id: session.projectId,
        title: session.title,
        created_at: session.createdAt,
        updated_at: session.updatedAt,
    }
}

export function rowToSession(row: SqlRow): ChatSession {
    return {
        id: requiredText(row.id),
        projectId: requiredText(row.project_id),
        title: requiredText(row.title),
        createdAt: requiredText(row.created_at),
        updatedAt: requiredText(row.updated_at),
        messages: [],
    }
}

export function messageToRow(message: ChatMessage): Record<string, SqlValue> {
    return {
        id: message.id,
        session_id: message.sessionId,
        role: message.role,
        content: message.content,
        context_used: optional(message.contextUsed),
        model_used: optional(message.modelUsed),
        created_at: message.createdAt,
    }
}

export function rowToMessage(row: SqlRow): ChatMessage {
    return {
        id: requiredText(row.id),
        sessionId: requiredText(row.session_id),
        role: requiredText(row.role) as ChatMessage["role"],
        content: requiredText(row.content),
        contextUsed: text(row.context_used),
        modelUsed: text(row.model_used),
        createdAt: requiredText(row.created_at),
    }
}

export function noteToRow(note: ProjectNote): Record<string, SqlValue> {
    return {
        id: note.id,
        project_id: note.projectId,
        content: note.content,
        category_id: optional(note.categoryId),
        created_at: note.createdAt,
        updated_at: note.updatedAt,
    }
}

export function rowToNote(row: SqlRow): ProjectNote {
    const categoryId = text(row.category_id)

    return {
        id: requiredText(row.id),
        projectId: requiredText(row.project_id),
        content: requiredText(row.content),
        categoryId,
        category: resolveNoteCategory(DEFAULT_NOTE_CATEGORIES, categoryId),
        createdAt: requiredText(row.created_at),
        updatedAt: requiredText(row.updated_at),
    }
}
