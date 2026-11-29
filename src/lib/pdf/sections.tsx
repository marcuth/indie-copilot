import { Fragment, type ReactElement, type ReactNode } from "react"
import { Link, Text, View } from "@react-pdf/renderer"

import {
    ACQUISITION_CHANNELS,
    AVAILABILITY_LABELS,
    VALIDATION_STRATEGIES,
    ageRangeLabel,
    genderLabel,
    labelFor,
} from "../labels"
import { billingSuffix, formatAmount } from "../billing"
import type { PlanningFieldKey } from "../planning"
import type { PdfStyles } from "./styles"
import { cleanText } from "./text"

// O conteúdo vem de JSON salvo (às vezes escrito pelo MCP ou de um backup
// antigo), então nada aqui presume que um campo exista.
type Data = Record<string, unknown>

function isObject(value: unknown): value is Data {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}

function objects(value: unknown): Data[] {
    return Array.isArray(value) ? value.filter(isObject) : []
}

function strings(value: unknown): string[] {
    return Array.isArray(value) ? value.map(cleanText).filter(Boolean) : []
}

/** Blocos pequenos não se dividem; os grandes precisam quebrar de página. */
const MAX_UNBROKEN_CHARS = 1200

function fitsTogether(value: unknown): boolean {
    return JSON.stringify(value ?? "").length <= MAX_UNBROKEN_CHARS
}

interface BlockProps {
    styles: PdfStyles
}

function Field({
    styles,
    label,
    value,
}: BlockProps & { label: string; value: unknown }): ReactElement | null {
    const text = cleanText(value)
    if (!text) return null
    return (
        <View style={styles.field} wrap={!fitsTogether(text)}>
            <Text style={styles.label}>{label.toUpperCase()}</Text>
            <Text>{text}</Text>
        </View>
    )
}

function Bullets({
    styles,
    items,
}: BlockProps & { items: string[] }): ReactElement {
    return (
        <View>
            {items.map((item, index) => (
                <View key={index} style={styles.bullet} wrap={false}>
                    <View style={styles.dot} />
                    <Text style={styles.bulletText}>{item}</Text>
                </View>
            ))}
        </View>
    )
}

function ListField({
    styles,
    label,
    value,
}: BlockProps & { label: string; value: unknown }): ReactElement | null {
    const items = strings(value)
    if (items.length === 0) return null
    return (
        <View style={styles.field} wrap={!fitsTogether(items)}>
            <Text style={styles.label}>{label.toUpperCase()}</Text>
            <Bullets styles={styles} items={items} />
        </View>
    )
}

function Chips({
    styles,
    items,
}: BlockProps & { items: string[] }): ReactElement | null {
    if (items.length === 0) return null
    return (
        <View style={styles.chips}>
            {items.map((item, index) => (
                <Text key={index} style={styles.chip}>
                    {item}
                </Text>
            ))}
        </View>
    )
}

function Product({
    styles,
    product,
    competitor = false,
}: BlockProps & { product: Data; competitor?: boolean }): ReactElement {
    const price = typeof product.price === "number" ? product.price : 0
    const currency = cleanText(product.currencyCode) || "BRL"
    const suffix = billingSuffix(cleanText(product.billingFrequency))
    // em concorrentes, preço zero costuma significar "não sei"
    const showPrice = !competitor || price > 0
    const description = cleanText(product.description)
    const mvp = cleanText(product.mvpDescription)
    const features = strings(product.features)

    return (
        <View style={styles.cardBlock} wrap={!fitsTogether(product)}>
            <View style={styles.cardHeader}>
                <Text style={[styles.cardTitle, styles.cardHeaderTitle]}>
                    {cleanText(product.name) || "Sem nome"}
                </Text>
                {showPrice && (
                    <View style={styles.cardAside}>
                        <Text style={styles.price}>
                            {formatAmount(price, currency)}
                        </Text>
                        {suffix ? (
                            <Text style={styles.muted}>{suffix}</Text>
                        ) : null}
                    </View>
                )}
            </View>
            {description ? (
                <Text style={{ marginBottom: 6 }}>{description}</Text>
            ) : null}
            {features.length > 0 && (
                <Bullets styles={styles} items={features} />
            )}
            {!competitor && (
                <Text style={[styles.muted, { marginTop: 6 }]}>
                    {product.includedInMvp
                        ? `Incluído no MVP${mvp ? `: ${mvp}` : ""}`
                        : "Pós-MVP"}
                </Text>
            )}
        </View>
    )
}

function Grid({
    styles,
    entries,
}: BlockProps & {
    entries: { label: string; content: ReactNode; compact: boolean }[]
}): ReactElement {
    return (
        <View style={styles.row}>
            {entries.map((entry) => (
                <View
                    key={entry.label}
                    style={styles.half}
                    wrap={!entry.compact}
                >
                    <View style={[styles.card, { flexGrow: 1 }]}>
                        <Text style={styles.label}>
                            {entry.label.toUpperCase()}
                        </Text>
                        {entry.content}
                    </View>
                </View>
            ))}
        </View>
    )
}

type Renderer = (styles: PdfStyles, data: Data) => ReactNode

const RENDERERS: Record<PlanningFieldKey, Renderer> = {
    problemSolution: (styles, data) => (
        <>
            <Field styles={styles} label="Problema" value={data.problem} />
            <Field styles={styles} label="Solução" value={data.solution} />
            <Field
                styles={styles}
                label="Para quem o problema importa"
                value={data.problemRelevantTo}
            />
            <Field
                styles={styles}
                label="Proposta de valor"
                value={data.valueProposition}
            />
            <ListField
                styles={styles}
                label="Vantagens competitivas"
                value={data.competitiveAdvantages}
            />
            <ListField
                styles={styles}
                label="Principais benefícios"
                value={data.mainBenefits}
            />
        </>
    ),
    targetAudience: (styles, data) => (
        <>
            <Chips
                styles={styles}
                items={[
                    cleanText(data.profession),
                    cleanText(data.location),
                    data.ageRange
                        ? ageRangeLabel(cleanText(data.ageRange))
                        : "",
                    data.gender
                        ? `Gênero: ${genderLabel(cleanText(data.gender))}`
                        : "",
                    data.incomeRange
                        ? `Renda: ${cleanText(data.incomeRange)}`
                        : "",
                ].filter(Boolean)}
            />
            <Field styles={styles} label="Persona" value={data.description} />
            <ListField styles={styles} label="Dores" value={data.painPoints} />
            <ListField styles={styles} label="Hábitos" value={data.habits} />
        </>
    ),
    competition: (styles, data) => (
        <>
            <Field
                styles={styles}
                label="Nosso diferencial"
                value={data.advantage}
            />
            <Field
                styles={styles}
                label="Alternativas indiretas"
                value={data.indirectAlternatives}
            />
            <Field
                styles={styles}
                label="Tamanho de mercado"
                value={data.marketSize}
            />
            {objects(data.competitors).map((competitor, index) => {
                const website = cleanText(competitor.website)
                const description = cleanText(competitor.description)
                return (
                    <Fragment key={index}>
                        <View
                            style={{ marginTop: 6 }}
                            wrap={false}
                            minPresenceAhead={80}
                        >
                            <Text style={styles.subheading}>
                                {cleanText(competitor.name) || "Concorrente"}
                            </Text>
                            {website ? (
                                <Link
                                    src={
                                        /^https?:\/\//i.test(website)
                                            ? website
                                            : `https://${website}`
                                    }
                                    style={[styles.link, { marginBottom: 6 }]}
                                >
                                    {website}
                                </Link>
                            ) : null}
                            {description ? (
                                <Text style={{ marginBottom: 8 }}>
                                    {description}
                                </Text>
                            ) : null}
                        </View>
                        {objects(competitor.productsOrServices).map(
                            (product, i) => (
                                <Product
                                    key={i}
                                    styles={styles}
                                    product={product}
                                    competitor
                                />
                            ),
                        )}
                    </Fragment>
                )
            })}
        </>
    ),
    swot: (styles, data) => (
        <Grid
            styles={styles}
            entries={[
                ["Forças", data.strengths],
                ["Fraquezas", data.weaknesses],
                ["Oportunidades", data.opportunities],
                ["Ameaças", data.threats],
            ].map(([label, value]) => ({
                label: label as string,
                content: <Bullets styles={styles} items={strings(value)} />,
                // listas longas se dividem; senão o quadrante inteiro
                // pularia de página e deixaria o título para trás
                compact: strings(value).length <= 6 && fitsTogether(value),
            }))}
        />
    ),
    businessModel: (styles, data) => (
        <>
            {objects(data.productsOrServices).map((product, index) => (
                <Product key={index} styles={styles} product={product} />
            ))}
        </>
    ),
    financials: (styles, data) => (
        <Field
            styles={styles}
            label="Custos iniciais e projetados"
            value={data.initialAndProjectedCosts}
        />
    ),
    risks: (styles, data) => (
        <>
            <Field styles={styles} label="Técnicos" value={data.technical} />
            <Field styles={styles} label="De mercado" value={data.market} />
            <Field styles={styles} label="De equipe" value={data.team} />
            <Field
                styles={styles}
                label="Mitigação"
                value={data.mitigationStrategies}
            />
        </>
    ),
    userAcquisition: (styles, data) => (
        <>
            <Field styles={styles} label="Estratégia" value={data.strategy} />
            <ListField
                styles={styles}
                label="Estratégias de validação"
                value={strings(data.validationStrategies).map((id) =>
                    labelFor(VALIDATION_STRATEGIES, id),
                )}
            />
            <ListField
                styles={styles}
                label="Canais de aquisição"
                value={strings(data.acquisitionChannels).map((id) =>
                    labelFor(ACQUISITION_CHANNELS, id),
                )}
            />
        </>
    ),
    marketing: (styles, data) => (
        <>
            <Field
                styles={styles}
                label="Conteúdo"
                value={data.contentStrategy}
            />
            <Field
                styles={styles}
                label="Redes sociais"
                value={data.socialMediaStrategy}
            />
            <Field
                styles={styles}
                label="Plano de lançamento"
                value={data.launchPlan}
            />
            <Field styles={styles} label="Marca" value={data.branding} />
        </>
    ),
    roadmap: (styles, data) => (
        <>
            {objects(data.milestones).map((milestone, index) => (
                <View
                    key={index}
                    style={styles.milestone}
                    wrap={!fitsTogether(milestone)}
                >
                    <Text style={styles.muted}>
                        {cleanText(milestone.timeframe)}
                    </Text>
                    <Text style={styles.cardTitle}>
                        {cleanText(milestone.name)}
                    </Text>
                    <Text>{cleanText(milestone.description)}</Text>
                </View>
            ))}
        </>
    ),
    team: (styles, data) => (
        <>
            {objects(data.members).map((member, index) => {
                const availability = cleanText(member.availability)
                return (
                    <View
                        key={index}
                        style={styles.cardBlock}
                        wrap={!fitsTogether(member)}
                    >
                        <Text style={styles.cardTitle}>
                            {cleanText(member.name) || "Sem nome"}
                        </Text>
                        <Text style={[styles.muted, { marginBottom: 6 }]}>
                            {AVAILABILITY_LABELS[availability] ?? availability}
                        </Text>
                        <Chips
                            styles={styles}
                            items={[
                                ...strings(member.roles),
                                ...strings(member.skills),
                            ]}
                        />
                        <Text>{cleanText(member.description)}</Text>
                    </View>
                )
            })}
        </>
    ),
    infrastructure: (styles, data) => (
        <>
            {(
                [
                    ["Hospedagem e cloud", data.hostingServices],
                    ["Integrações e APIs", data.integrations],
                    ["Ferramentas gerais", data.generalTools],
                ] as const
            ).map(([label, value]) => (
                <ListField
                    key={label}
                    styles={styles}
                    label={label}
                    value={objects(value).map((item) =>
                        [cleanText(item.name), cleanText(item.role)]
                            .filter(Boolean)
                            .join(" · "),
                    )}
                />
            ))}
        </>
    ),
}

export function SectionContent({
    styles,
    sectionKey,
    raw,
}: BlockProps & {
    sectionKey: PlanningFieldKey
    raw: string
}): ReactElement {
    let data: unknown
    try {
        data = JSON.parse(raw)
    } catch {
        data = null
    }
    // Conteúdo legado em texto puro
    if (!isObject(data)) return <Text>{cleanText(raw)}</Text>

    return <>{RENDERERS[sectionKey](styles, data)}</>
}
