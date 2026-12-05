type TelegramResult = { ok: boolean; skipped?: boolean; error?: string }

export async function sendTelegram(text: string): Promise<TelegramResult> {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim()
  if (!token || !chatId) return { ok: false, skipped: true }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
    })
    if (!response.ok) {
      const body = await response.text().catch(() => '')
      return { ok: false, error: `Telegram respondio ${response.status}: ${body.slice(0, 200)}` }
    }
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Error de red' }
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
