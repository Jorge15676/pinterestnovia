import { NextResponse } from 'next/server'
import { addPin, listPins } from '../../../lib/data'
import { appLink, sendTelegram } from '../../../lib/notify'
import { fetchPinMetadata } from '../../../lib/pinterest'
import { isRole } from '../../../lib/types'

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
    const pin = await addPin({ ...metadata, added_by: author })

    if (!existed && author === 'Novia') {
      const link = appLink(pin.id)
      await sendTelegram(
        `Tu novia ha añadido un pin nuevo a Nuestro Tablon:\n${pin.title || metadata.source_url}${link ? `\n\n${link}` : ''}`,
      )
    }

    return NextResponse.json({ pin, existed })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo importar el pin' },
      { status: 500 },
    )
  }
}
