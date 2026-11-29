// Sem dependências do Tauri nem do React: usado pela UI, pelo PDF e pelo MCP.

export const BILLING_FREQUENCIES = [
    { value: "one-time", label: "Pagamento único", suffix: "pagamento único" },
    { value: "weekly", label: "Semanal", suffix: "/ semana" },
    { value: "monthly", label: "Mensal", suffix: "/ mês" },
    { value: "quarterly", label: "Trimestral", suffix: "/ trimestre" },
    { value: "semiannual", label: "Semestral", suffix: "/ semestre" },
    { value: "yearly", label: "Anual", suffix: "/ ano" },
    { value: "usage", label: "Por uso", suffix: "por uso" },
] as const

export type BillingFrequency = (typeof BILLING_FREQUENCIES)[number]["value"]

export const BILLING_FREQUENCY_VALUES = BILLING_FREQUENCIES.map(
    (item) => item.value,
) as [BillingFrequency, ...BillingFrequency[]]

export const DEFAULT_BILLING_FREQUENCY: BillingFrequency = "monthly"

/** Vazio quando não informada (produtos salvos antes de o campo existir). */
export function billingSuffix(value: string | undefined): string {
    return (
        BILLING_FREQUENCIES.find((item) => item.value === value)?.suffix ?? ""
    )
}

const CURRENCY_SYMBOLS: Record<string, string> = {
    BRL: "R$",
    USD: "$",
    EUR: "€",
}

export function formatAmount(price: number, currencyCode: string): string {
    const symbol = CURRENCY_SYMBOLS[currencyCode] ?? currencyCode
    return `${symbol} ${Number(price).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`
}
