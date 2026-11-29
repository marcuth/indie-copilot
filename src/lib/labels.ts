// Rótulos dos valores fixos do planejamento, usados nas páginas e no PDF.

export const VALIDATION_STRATEGIES = [
    { id: "landing-page", label: "Landing Page com Pré-cadastro" },
    { id: "user-interviews", label: "Entrevistas com Usuários 1-a-1" },
    { id: "simple-mvp", label: "MVP Simples (No-Code ou Protótipo)" },
    { id: "prototype", label: "Protótipo Navegável (Figma)" },
    { id: "cold-email", label: "Cold Email / Prospecção Direta" },
    { id: "whatsapp-group", label: "Grupo VIP no WhatsApp / Discord" },
    { id: "online-community", label: "Validação em Comunidades (Reddit/X)" },
    { id: "social-media", label: "Testes de Demanda em Redes Sociais" },
    { id: "market-research", label: "Formulários e Pesquisa de Mercado" },
    { id: "a-b-testing", label: "Testes A/B de Copy e Oferta" },
]

export const ACQUISITION_CHANNELS = [
    { id: "twitter-x", label: "Twitter / X (Build in Public)" },
    { id: "linkedin", label: "LinkedIn Orgânico" },
    { id: "seo", label: "SEO & Tráfego Orgânico" },
    { id: "content-marketing", label: "Marketing de Conteúdo / Blog" },
    { id: "communities", label: "Comunidades (Reddit, Indie Hackers)" },
    { id: "youtube", label: "YouTube / Vídeos" },
    { id: "cold-outreach", label: "Cold Outreach Ativo" },
    { id: "email-marketing", label: "Email Marketing / Newsletter" },
    { id: "google-ads", label: "Google Ads (Search)" },
    { id: "meta-ads", label: "Meta Ads (Instagram/FB)" },
    { id: "referrals", label: "Programa de Indicação (Viral Loop)" },
    { id: "partnerships", label: "Parcerias e Co-marketing" },
    { id: "influencers", label: "Micro-influenciadores de Nicho" },
    { id: "events", label: "Meetups & Eventos de Tecnologia" },
    { id: "podcast", label: "Podcasts & Entrevistas" },
    { id: "tiktok", label: "TikTok / Shorts" },
]

export const AVAILABILITY_LABELS: Record<string, string> = {
    "full-time": "Tempo Integral (Full-time)",
    "part-time": "Meio Período (Part-time)",
    limited: "Disponibilidade Limitada",
    "weekends-only": "Finais de Semana",
    advisory: "Mentor / Conselheiro",
    freelancer: "Freelancer / Sob Demanda",
}

export function labelFor(
    options: { id: string; label: string }[],
    id: string,
): string {
    return options.find((option) => option.id === id)?.label ?? id
}

export function ageRangeLabel(value: string): string {
    if (value === "all") return "Todas as idades"
    return value === "65+" ? "65 anos ou mais" : `${value} anos`
}

export function genderLabel(value: string): string {
    if (value === "male") return "Masculino"
    return value === "female" ? "Feminino" : "Todos"
}
