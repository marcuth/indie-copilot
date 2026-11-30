import { DEFAULT_BRAND_COLOR, dominantColor } from "./colors"

const IMAGE_SIZE = 256

async function drawImage(source: string): Promise<CanvasRenderingContext2D> {
    const image = new Image()
    image.src = source
    await image.decode()

    const canvas = document.createElement("canvas")
    canvas.width = IMAGE_SIZE
    canvas.height = IMAGE_SIZE
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Não foi possível processar a imagem.")

    context.imageSmoothingQuality = "high"
    context.drawImage(image, 0, 0, IMAGE_SIZE, IMAGE_SIZE)
    return context
}

/** O PDF só aceita PNG e JPEG; as logos são WebP e a do app é SVG. */
export async function toPng(source: string): Promise<string> {
    return (await drawImage(source)).canvas.toDataURL("image/png")
}

export async function brandColorFromLogo(
    logo: string | undefined,
): Promise<string> {
    if (!logo) return DEFAULT_BRAND_COLOR
    try {
        const context = await drawImage(logo)
        const { data } = context.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE)
        return dominantColor(data) ?? DEFAULT_BRAND_COLOR
    } catch {
        return DEFAULT_BRAND_COLOR
    }
}
