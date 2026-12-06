import { NextResponse } from 'next/server'
import { addPin, getRoleNames, listPins } from '../../../lib/data'
import { appLink, logTelegramResult, sendTelegram } from '../../../lib/notify'
import { fetchPinMetadata } from '../../../lib/pinterest'
import { boardTitle, isRole } from '../../../lib/types'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Peticion invalida' }, { status: 400 })
  }

  const rawUrl = typeof body?.url === 'string' ? body.url.trim() : ''
  const author = isRole(body?.author) ? body.author : 'Novio'
  if (!rawUrl) return NextResponse.json({ error: 'Pega un enlace de Pinterest' }, { status: 400 })

  try {
    const metadata = await fetchPinMetadata(rawUrl)
    const existed = (await listPins()).some((pin) => pin.source_url === metadata.source_url)
    const names = await getRoleNames()
    const pin = await addPin({ ...metadata, added_by: author })

    if (!existed && author === 'Novia') {
      const link = appLink(pin.id)
      const result = await sendTelegram(
        `${names.Novia} ha añadido un pin a ${boardTitle(names)}:\n${pin.title || metadata.source_url}${link ? `\n\n${link}` : ''}`,
        pin.image_url || undefined,
      )
      logTelegramResult('pin nuevo', result)
    }

    return NextResponse.json({ pin, existed })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo importar el pin' },
      { status: 500 },
    )
  }
}
