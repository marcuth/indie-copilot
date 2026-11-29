import { StyleSheet } from "@react-pdf/renderer"

import type { BrandPalette } from "./colors"

export const SANS = "Nunito Sans"
export const SERIF = "Merriweather"

const GRAY = "#5f6673"
const LINE = "#e3e6ea"
const TEXT = "#1f232b"

export type PdfStyles = ReturnType<typeof createStyles>

export function createStyles(palette: BrandPalette) {
    return StyleSheet.create({
        page: {
            paddingTop: 52,
            paddingBottom: 68,
            paddingHorizontal: 48,
            fontFamily: SANS,
            fontSize: 10,
            color: TEXT,
            lineHeight: 1.5,
        },

        // Capa
        cover: { fontFamily: SANS, color: TEXT },
        coverBand: {
            height: 430,
            backgroundColor: palette.accent,
            color: palette.onAccent,
            paddingHorizontal: 56,
            justifyContent: "flex-end",
            paddingBottom: 48,
        },
        coverLogoFrame: {
            width: 104,
            height: 104,
            borderRadius: 24,
            backgroundColor: "#ffffff",
            padding: 8,
            marginBottom: 36,
        },
        coverLogo: { width: 88, height: 88, borderRadius: 18 },
        coverMonogram: {
            width: 88,
            height: 88,
            borderRadius: 18,
            backgroundColor: palette.soft,
            alignItems: "center",
            justifyContent: "center",
        },
        coverMonogramText: {
            fontFamily: SERIF,
            fontWeight: 900,
            fontSize: 44,
            lineHeight: 1,
            color: palette.ink,
        },
        coverEyebrow: {
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 2,
            marginBottom: 10,
        },
        coverTitle: {
            fontFamily: SERIF,
            fontWeight: 900,
            fontSize: 36,
            lineHeight: 1.25,
        },
        coverSlogan: { fontSize: 15, marginTop: 12 },
        coverBody: { paddingHorizontal: 56, paddingTop: 40 },
        coverDescription: { fontSize: 12, lineHeight: 1.65 },
        coverFacts: {
            flexDirection: "row",
            flexWrap: "wrap",
            marginTop: 32,
            borderTopWidth: 1,
            borderTopColor: LINE,
            paddingTop: 18,
        },
        coverFact: { width: "50%", marginBottom: 14, paddingRight: 12 },

        // Sumário
        tocTitle: {
            fontFamily: SERIF,
            fontWeight: 900,
            fontSize: 22,
            marginBottom: 24,
        },
        tocGroup: { marginBottom: 18 },
        tocItem: {
            color: TEXT,
            textDecoration: "none",
            fontSize: 12,
            paddingVertical: 6,
            borderBottomWidth: 1,
            borderBottomColor: LINE,
        },

        // Conteúdo
        category: {
            fontSize: 9,
            fontWeight: 800,
            letterSpacing: 1.6,
            color: palette.ink,
            marginBottom: 8,
        },
        sectionSpacing: { marginTop: 24 },
        sectionHeader: {
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 14,
            paddingBottom: 8,
            borderBottomWidth: 2,
            borderBottomColor: palette.accent,
        },
        sectionTitle: {
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: 17,
            lineHeight: 1.3,
        },
        label: {
            fontSize: 8,
            fontWeight: 800,
            letterSpacing: 1,
            color: GRAY,
            marginBottom: 3,
        },
        field: { marginBottom: 12 },
        subheading: {
            fontSize: 11,
            fontWeight: 800,
            color: palette.ink,
            marginTop: 4,
            marginBottom: 8,
        },
        row: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 },
        half: { width: "50%", paddingHorizontal: 5, marginBottom: 10 },
        card: {
            backgroundColor: palette.soft,
            borderRadius: 8,
            padding: 12,
        },
        cardBlock: {
            borderWidth: 1,
            borderColor: LINE,
            borderRadius: 8,
            padding: 12,
            marginBottom: 10,
        },
        cardHeader: {
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
        },
        cardTitle: { fontSize: 11.5, fontWeight: 800 },
        cardHeaderTitle: { flex: 1 },
        cardAside: { alignItems: "flex-end", marginLeft: 12 },
        price: { fontSize: 14, fontWeight: 800, color: palette.ink },
        muted: { color: GRAY, fontSize: 9 },
        bullet: { flexDirection: "row", marginBottom: 3 },
        dot: {
            width: 4,
            height: 4,
            borderRadius: 2,
            backgroundColor: palette.accent,
            marginTop: 5.5,
            marginRight: 7,
        },
        bulletText: { flex: 1 },
        chips: { flexDirection: "row", flexWrap: "wrap" },
        chip: {
            backgroundColor: palette.soft,
            borderRadius: 4,
            paddingVertical: 3,
            paddingHorizontal: 7,
            marginRight: 5,
            marginBottom: 5,
            fontSize: 9,
        },
        milestone: {
            borderLeftWidth: 2,
            borderLeftColor: palette.accent,
            paddingLeft: 12,
            marginBottom: 12,
        },
        link: { color: palette.ink, textDecoration: "none" },

        footer: {
            position: "absolute",
            bottom: 28,
            left: 48,
            right: 48,
            borderTopWidth: 1,
            borderTopColor: LINE,
            paddingTop: 8,
            fontSize: 8,
            color: GRAY,
        },

        // Assinatura do Indie Copilot (cores fixas, não as do projeto)
        signature: {
            marginTop: 36,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#1a1a1a",
            borderRadius: 12,
            padding: 18,
        },
        signatureLogo: { width: 44, height: 44, marginRight: 14 },
        signatureCaption: { fontSize: 8.5, color: "#b8bdc6" },
        signatureName: {
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: 14,
            lineHeight: 1.4,
            color: "#ffffff",
        },
        signatureLink: {
            fontSize: 9.5,
            color: "#b9e300",
            textDecoration: "none",
        },
    })
}
