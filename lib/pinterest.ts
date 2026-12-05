import { upgradePinImage } from './images'
import { cleanPinTexts } from './text'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'

function metaContent(html: string, names: string[]) {
  for (const name of names) {
    const patterns = [
      new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']`, 'i'),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`, 'i'),
    ]
    for (const pattern of patterns) {
      const match = html.match(pattern)
      if (match?.[1]) return match[1]
    }
  }
  return null
}

export async function resolvePinterestUrl(input: string): Promise<string> {
  const url = new URL(input.trim())
  if (!/(^|\.)pin\.it$/i.test(url.hostname)) return url.toString()
  const response = await fetch(url.toString(), {
    redirect: 'follow',
    headers: { 'User-Agent': UA, Accept: 'text/html' },
  })
  return response.url || url.toString()
}

export function canonicalPinUrl(input: string): string | null {
  try {
    const url = new URL(input)
    const match = url.pathname.match(/\/pin\/(\d+)/)
    if (!match) return null
    return `https://www.pinterest.com/pin/${match[1]}/`
  } catch {
    return null
  }
}

export type PinMetadata = {
  source_url: string
  title: string | null
  description: string | null
  image_url: string | null
  media_url: string | null
  type: 'image' | 'video'
}

export async function fetchPinMetadata(rawUrl: string): Promise<PinMetadata> {
  const resolved = await resolvePinterestUrl(rawUrl)
  const canonical = canonicalPinUrl(resolved)
  if (!canonical) {
    throw new Error('Ese enlace no es un pin. Para el tablero entero usa el boton Sincronizar.')
  }

  let title: string | null = null
  let description: string | null = null
  let image: string | null = null
  let video: string | null = null

  try {
    const oembed = await fetch(`https://www.pinterest.com/oembed.json?url=${encodeURIComponent(canonical)}`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    })
    if (oembed.ok) {
      const data: any = await oembed.json()
      title = data?.title || null
      image = data?.thumbnail_url || null
      description = data?.description || null
    }
  } catch {
    // seguimos con el HTML
  }

  if (!image || !title || !video) {
    try {
      const response = await fetch(canonical, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
        redirect: 'follow',
      })
      const html = await response.text()
      title = title || metaContent(html, ['og:title', 'twitter:title'])
      description = description || metaContent(html, ['og:description', 'twitter:description', 'description'])
      image = image || metaContent(html, ['og:image', 'twitter:image'])
      video =
        metaContent(html, ['og:video', 'og:video:url', 'twitter:player:stream']) ||
        (html.match(/https:\/\/[^"'\s<>]+\.(?:mp4|webm|mov|m4v|m3u8)(?:\?[^"'\s<>]*)?/i)?.[0] || null)
    } catch {
      // sin HTML, nos quedamos con lo que haya
    }
  }

  if (!image && !video) {
    throw new Error('Pinterest no devolvió la imagen de ese pin. Puede ser privado: usa Sincronizar.')
  }

  const finalImage = upgradePinImage(image)
  const finalVideo = video || null
  const cleaned = cleanPinTexts(title, description)

  return {
    source_url: canonical,
    title: cleaned.title,
    description: cleaned.description,
    image_url: finalImage,
    media_url: finalVideo || finalImage,
    type: finalVideo ? 'video' : 'image',
  }
}
