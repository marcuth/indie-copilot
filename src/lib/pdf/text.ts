const REPLACEMENTS: Record<string, string> = {
    "→": "->",
    "←": "<-",
    "↔": "<->",
    "⇒": "=>",
    "≥": ">=",
    "≤": "<=",
    "✓": "-",
    "✔": "-",
    "\t": "    ",
}

/**
 * As fontes embutidas no PDF não têm emojis nem alguns símbolos, que sairiam
 * como caracteres trocados.
 */
export function cleanText(value: unknown): string {
    if (typeof value !== "string") return ""
    return value
        .replace(/[→←↔⇒≥≤✓✔\t]/g, (char) => REPLACEMENTS[char])
        .replace(/(?![©®™])\p{Extended_Pictographic}/gu, "")
        .replace(/\u200d|\ufe0f|\u20e3|\p{Emoji_Modifier}/gu, "")
        .replace(/\p{Regional_Indicator}/gu, "")
        .replace(/\r\n?/g, "\n")
        .trim()
}

const MAX_WORD = 28

/**
 * Sem hifenização (a padrão é em inglês), mas palavras enormes, como URLs,
 * ainda precisam poder quebrar para não sair da página.
 */
export function splitWord(word: string): string[] {
    if (word.length <= MAX_WORD) return [word]
    return word.match(new RegExp(`.{1,${MAX_WORD}}`, "g")) ?? [word]
}
