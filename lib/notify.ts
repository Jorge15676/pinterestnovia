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
  const base = (process.env.APP_URL || '').trim().replace(/\/$/, '')
  if (!base) return ''
  return pinId ? `${base}/?pin=${encodeURIComponent(pinId)}` : base
}
