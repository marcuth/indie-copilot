import type {
    ChatCompletionMessageFunctionToolCall,
    ChatCompletionMessageParam,
} from "openai/resources/chat/completions"
import type OpenAI from "openai"

import { prepareWebTool, WEB_TOOLS } from "./web-tools"
import type { FirecrawlConfig } from "./firecrawl"

/** Rodadas de ferramentas por resposta; depois disso o modelo precisa responder. */
const MAX_TOOL_ROUNDS = 5

interface StreamReplyOptions {
    client: OpenAI
    model: string
    messages: ChatCompletionMessageParam[]
    /** null desliga a busca na web */
    web: FirecrawlConfig | null
    /** Recebe a resposta inteira acumulada até agora */
    onContent: (content: string) => void
    onActivity: (activity: string | null) => void
}

export async function streamReply({
    client,
    model,
    messages,
    web,
    onContent,
    onActivity,
}: StreamReplyOptions): Promise<void> {
    const conversation = [...messages]
    let content = ""

    for (let round = 0; ; round++) {
        const lastRound = round >= MAX_TOOL_ROUNDS
        const stream = await client.chat.completions.create({
            model,
            stream: true,
            messages: conversation,
            ...(web
                ? {
                      tools: WEB_TOOLS,
                      tool_choice: lastRound ? "none" : "auto",
                  }
                : {}),
        })

        const calls: ChatCompletionMessageFunctionToolCall[] = []
        let roundText = ""

        for await (const chunk of stream) {
            const delta = chunk.choices[0]?.delta

            // Os pedaços de cada chamada chegam separados, ligados pelo índice
            for (const part of delta?.tool_calls ?? []) {
                const call = (calls[part.index ?? 0] ??= {
                    id: "",
                    type: "function",
                    function: { name: "", arguments: "" },
                })
                if (part.id) call.id = part.id
                if (part.function?.name) call.function.name = part.function.name
                call.function.arguments += part.function?.arguments ?? ""
            }

            const text = delta?.content ?? ""
            if (!text) continue
            // separa o que foi dito antes e depois de uma busca
            if (!roundText && content) content += "\n\n"
            roundText += text
            content += text
            onActivity(null)
            onContent(content)
        }

        const requested = calls.filter(Boolean)
        if (!web || lastRound || requested.length === 0) return

        requested.forEach((call, index) => {
            call.id ||= `call_${round}_${index}`
        })
        conversation.push({
            role: "assistant",
            content: roundText || null,
            tool_calls: requested,
        })

        for (const call of requested) {
            const tool = prepareWebTool(
                web,
                call.function.name,
                call.function.arguments,
            )
            onActivity(tool.activity)
            conversation.push({
                role: "tool",
                tool_call_id: call.id,
                content: await tool.run(),
            })
        }
        onActivity("Analisando os resultados")
    }
}
