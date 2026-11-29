import { Document, Image, Link, Page, Text, View } from "@react-pdf/renderer"
import { Fragment, type ReactElement } from "react"

import { PLANNING_CATEGORIES } from "../planning"
import type { BrandPalette } from "./colors"
import { SectionContent } from "./sections"
import type { Project } from "../../types"
import { createStyles } from "./styles"
import { cleanText } from "./text"

export const REPOSITORY_URL = "https://github.com/marcuth/indie-copilot"

export interface ProjectDocumentProps {
    project: Project
    palette: BrandPalette
    /** PNG como data URL */
    projectLogo?: string
    appLogo: string
    generatedAt: Date
}

export function ProjectDocument({
    project,
    palette,
    projectLogo,
    appLogo,
    generatedAt,
}: ProjectDocumentProps): ReactElement {
    const styles = createStyles(palette)
    const name = cleanText(project.name) || "Projeto"
    const date = generatedAt.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    })
    const facts = [
        ["Categoria", cleanText(project.category?.name)],
        ["Website", cleanText(project.website)],
        [
            "Estágio",
            project.alreadyExists
                ? "Produto no mercado"
                : "Em ideação / construção",
        ],
        ["Gerado em", date],
    ].filter(([, value]) => value)

    return (
        <Document
            title={`${name} — Plano do Projeto`}
            author={name}
            creator="Indie Copilot"
            producer="Indie Copilot"
            language="pt-BR"
        >
            <Page size="A4" style={styles.cover}>
                <View style={styles.coverBand}>
                    <View style={styles.coverLogoFrame}>
                        {projectLogo ? (
                            <Image src={projectLogo} style={styles.coverLogo} />
                        ) : (
                            <View style={styles.coverMonogram}>
                                <Text style={styles.coverMonogramText}>
                                    {name.charAt(0).toUpperCase()}
                                </Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.coverEyebrow}>PLANO DO PROJETO</Text>
                    <Text style={styles.coverTitle}>{name}</Text>
                    {project.slogan ? (
                        <Text style={styles.coverSlogan}>
                            {cleanText(project.slogan)}
                        </Text>
                    ) : null}
                </View>
                <View style={styles.coverBody}>
                    <Text style={styles.coverDescription}>
                        {cleanText(project.description)}
                    </Text>
                    <View style={styles.coverFacts}>
                        {facts.map(([label, value]) => (
                            <View key={label} style={styles.coverFact}>
                                <Text style={styles.label}>
                                    {label.toUpperCase()}
                                </Text>
                                <Text>{value}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </Page>

            <Page size="A4" style={styles.page}>
                <Text style={styles.tocTitle}>Sumário</Text>
                {PLANNING_CATEGORIES.map((category) => (
                    <View key={category.id} style={styles.tocGroup}>
                        <Text style={styles.category}>
                            {category.label.toUpperCase()}
                        </Text>
                        {category.sections.map((section) => (
                            <Link
                                key={section.key}
                                src={`#${section.key}`}
                                style={styles.tocItem}
                            >
                                {section.label}
                            </Link>
                        ))}
                    </View>
                ))}
            </Page>

            <Page size="A4" style={styles.page}>
                {/* Elementos fixos vêm primeiro para saírem em todas as páginas.
                    Sem número de página de propósito: um texto com `render`
                    faz o react-pdf multiplicar o lineHeight a cada recálculo,
                    estragando o espaçamento. */}
                <Text style={styles.footer} fixed>
                    {name} · Plano do Projeto
                </Text>

                {/* títulos e conteúdo são irmãos diretos na página: só assim o
                    minPresenceAhead evita um título sozinho no fim da folha */}
                {PLANNING_CATEGORIES.flatMap((category, categoryIndex) =>
                    category.sections.map((section, sectionIndex) => (
                        <Fragment key={section.key}>
                            <View
                                id={section.key}
                                break={categoryIndex > 0 && sectionIndex === 0}
                                wrap={false}
                                // a primeira linha da SWOT é mais alta
                                minPresenceAhead={
                                    section.key === "swot" ? 280 : 170
                                }
                                style={
                                    sectionIndex > 0
                                        ? styles.sectionSpacing
                                        : undefined
                                }
                            >
                                {sectionIndex === 0 && (
                                    <Text style={styles.category}>
                                        {category.label.toUpperCase()}
                                    </Text>
                                )}
                                <View style={styles.sectionHeader}>
                                    <Text style={styles.sectionTitle}>
                                        {section.label}
                                    </Text>
                                </View>
                            </View>
                            <SectionContent
                                styles={styles}
                                sectionKey={section.key}
                                raw={project[section.key] ?? ""}
                            />
                        </Fragment>
                    )),
                )}

                <View style={styles.signature} wrap={false}>
                    <Image src={appLogo} style={styles.signatureLogo} />
                    <View>
                        <Text style={styles.signatureCaption}>
                            Planejado com
                        </Text>
                        <Text style={styles.signatureName}>Indie Copilot</Text>
                        <Link src={REPOSITORY_URL} style={styles.signatureLink}>
                            github.com/marcuth/indie-copilot
                        </Link>
                    </View>
                </View>
            </Page>
        </Document>
    )
}
