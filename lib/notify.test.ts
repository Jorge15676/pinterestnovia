import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  appLink,
  commentTelegramMessage,
  reactionTelegramMessage,
  sendTelegram,
} from './notify'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test-bot-token')
  vi.stubEnv('TELEGRAM_CHAT_ID', 'test-chat')
  vi.stubEnv('APP_URL', 'https://board.example')
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', '')
  vi.stubEnv('VERCEL_URL', '')
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('Telegram pin notifications', () => {
  it('links directly to the selected pin in the board', () => {
    expect(appLink('pin-123')).toBe('https://board.example/?pin=pin-123')
  })

  it('includes the reply, parent comment, pin title, and exact pin link', () => {
    const message = commentTelegramMessage({
      authorName: 'Covita',
      boardName: 'Board Covita y Jorge',
      content: 'Me encanta este sitio',
      isReply: true,
      parentContent: 'Deberíamos ir aquí',
      pinId: 'pin-123',
      pinTitle: 'Un viaje juntos',
    })

    expect(message).toContain('Me encanta este sitio')
    expect(message).toContain('Responde a: “Deberíamos ir aquí”')
    expect(message).toContain('📌 Un viaje juntos')
    expect(message).toContain('https://board.example/?pin=pin-123')
  })

  it('includes the reaction and exact pin link', () => {
    const message = reactionTelegramMessage({
      authorName: 'Covita',
      boardName: 'Board Covita y Jorge',
      emoji: '❤️',
      pinId: 'pin-456',
      pinTitle: 'Un pin bonito',
    })

    expect(message).toContain('reaccionó con ❤️')
    expect(message).toContain('📌 Un pin bonito')
    expect(message).toContain('https://board.example/?pin=pin-456')
  })

  it('sends the pin image with the notification as its caption', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }))

    const result = await sendTelegram(
      'Covita comentó.\nhttps://board.example/?pin=pin-123',
      'https://cdn.example/pin.jpg',
    )

    expect(result).toEqual({ ok: true })
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.telegram.org/bottest-bot-token/sendPhoto')
    expect(JSON.parse(String(options?.body))).toMatchObject({
      chat_id: 'test-chat',
      photo: 'https://cdn.example/pin.jpg',
      caption: 'Covita comentó.\nhttps://board.example/?pin=pin-123',
    })
  })

  it('sends the full notification separately when its photo caption is too long', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }))
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }))
    const text = `Covita comentó.\n${'x'.repeat(1200)}\nhttps://board.example/?pin=pin-123`

    const result = await sendTelegram(text, 'https://cdn.example/pin.jpg')

    expect(result).toEqual({ ok: true })
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body)).caption).toHaveLength(1000)
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body)).text).toBe(text)
  })

  it('falls back to the full text and link when Telegram rejects the image', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response('{"ok":false,"description":"photo unavailable"}', { status: 400 }),
      )
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }))

    const result = await sendTelegram(
      'Covita reaccionó con ❤️.\nhttps://board.example/?pin=pin-123',
      'https://cdn.example/pin.jpg',
    )

    expect(result).toMatchObject({ ok: true, photoFallback: true })
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.telegram.org/bottest-bot-token/sendMessage',
      expect.objectContaining({
        body: expect.stringContaining('https://board.example/?pin=pin-123'),
      }),
    )
  })
})
