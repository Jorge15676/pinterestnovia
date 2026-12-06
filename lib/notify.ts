type TelegramResult = {
  ok: boolean
  skipped?: boolean
  photoFallback?: boolean
  error?: string
}

type CommentNotification = {
  authorName: string
  boardName: string
  content: string
  isReply: boolean
  parentContent?: string | null
  pinId: string
  pinTitle?: string | null
}

type ReactionNotification = {
  authorName: string
  boardName: string
  emoji: string
  pinId: string
  pinTitle?: string | null
}

const TELEGRAM_CAPTION_LIMIT = 1000

function excerpt(value: string, limit: number) {
  const characters = Array.from(value.trim())
  return characters.length > limit
    ? `${characters.slice(0, limit - 1).join('')}…`
    : value.trim()
}

async function telegramRequest(
  token: string,
  method: 'sendMessage' | 'sendPhoto',
  body: Record<string, string | boolean>,
): Promise<TelegramResult> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const responseBody = await response.text()
    let apiError = ''
    try {
      const result = JSON.parse(responseBody)
      if (result.ok === false) apiError = String(result.description || 'Telegram rechazó el envío')
    } catch {}

    if (!response.ok || apiError) {
      return {
        ok: false,
        error: `Telegram respondió ${response.status}: ${(apiError || responseBody).slice(0, 200)}`,
      }
    }
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Error de red' }
  }
}

export async function sendTelegram(text: string, photoUrl?: string): Promise<TelegramResult> {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim()
  if (!token || !chatId) return { ok: false, skipped: true }

  const photo = (photoUrl || '').trim()
  if (photo) {
    const characters = Array.from(text)
    const tooLongForCaption = characters.length > TELEGRAM_CAPTION_LIMIT
    const caption = tooLongForCaption
      ? `${characters.slice(0, TELEGRAM_CAPTION_LIMIT - 1).join('')}…`
      : text
    const photoResult = await telegramRequest(token, 'sendPhoto', {
      chat_id: chatId,
      photo,
      caption,
    })

    if (photoResult.ok) {
      if (tooLongForCaption) {
        const fullTextResult = await telegramRequest(token, 'sendMessage', {
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        })
        if (!fullTextResult.ok) {
          return {
            ok: false,
            error: `La foto se envió, pero falló el mensaje completo: ${fullTextResult.error}`,
          }
        }
      }
      return { ok: true }
    }

    const fallbackResult = await telegramRequest(token, 'sendMessage', {
      chat_id: chatId,
      text,
      disable_web_page_preview: false,
    })
    if (fallbackResult.ok) {
      return { ok: true, photoFallback: true, error: photoResult.error }
    }
    return {
      ok: false,
      error: `Fallaron el envío de la foto y el mensaje alternativo: ${photoResult.error}; ${fallbackResult.error}`,
    }
  }

  return telegramRequest(token, 'sendMessage', {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  })
}

export function commentTelegramMessage({
  authorName,
  boardName,
  content,
  isReply,
  parentContent,
  pinId,
  pinTitle,
}: CommentNotification) {
  const pin = pinTitle?.trim() ? `\n\n📌 ${excerpt(pinTitle, 150)}` : ''
  const parent = isReply && parentContent?.trim()
    ? `\n\nResponde a: “${excerpt(parentContent, 240)}”`
    : ''
  const link = appLink(pinId)
  return `💬 ${authorName} ${isReply ? 'respondió a un comentario' : 'comentó'} en ${boardName}:\n\n“${content}”${parent}${pin}${link ? `\n\nVer este pin en el tablón: ${link}` : ''}`
}

export function reactionTelegramMessage({
  authorName,
  boardName,
  emoji,
  pinId,
  pinTitle,
}: ReactionNotification) {
  const pin = pinTitle?.trim() ? `\n\n📌 ${pinTitle.trim()}` : ''
  const link = appLink(pinId)
  return `✨ ${authorName} reaccionó con ${emoji} a un pin de ${boardName}.${pin}${link ? `\n\nVer este pin en el tablón: ${link}` : ''}`
}

export function logTelegramResult(context: string, result: TelegramResult) {
  if (result.skipped) {
    console.warn(`[telegram] ${context} no enviado: Telegram no está configurado.`)
  } else if (!result.ok) {
    console.error(`[telegram] ${context} no enviado: ${result.error || 'Error desconocido'}`)
  } else if (result.photoFallback) {
    console.warn(`[telegram] ${context} enviado sin foto: ${result.error || 'Telegram rechazó la imagen'}`)
  }
}

export function appLink(pinId?: string) {
  const candidates = [
    process.env.APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ]

  for (const candidate of candidates) {
    const value = (candidate || '').trim()
    if (!value) continue
    try {
      const url = new URL(value.includes('://') ? value : `https://${value}`)
      if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') continue
      const link = new URL('/', url.origin)
      if (pinId) link.searchParams.set('pin', pinId)
      return link.toString()
    } catch {
      continue
    }
  }

  return ''
}
