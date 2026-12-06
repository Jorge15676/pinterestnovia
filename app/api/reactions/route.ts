import { NextResponse } from 'next/server'
import { getPinById, getRoleNames, removePinReaction, savePinReaction } from '../../../lib/data'
import { logTelegramResult, reactionTelegramMessage, sendTelegram } from '../../../lib/notify'
import { boardTitle, isReactionEmoji, isRole } from '../../../lib/types'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

async function readBody(req: Request) {
  try {
    return await req.json()
  } catch {
    return null
  }
}

export async function POST(req: Request) {
  const body = await readBody(req)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Petición inválida' }, { status: 400 })
  }

  const pinId = typeof body.pinId === 'string' ? body.pinId.trim() : ''
  if (!pinId) return NextResponse.json({ error: 'Falta el pin' }, { status: 400 })
  if (!isRole(body.author)) {
    return NextResponse.json({ error: 'El perfil no es válido' }, { status: 400 })
  }
  if (!isReactionEmoji(body.emoji)) {
    return NextResponse.json({ error: 'La reacción no es válida' }, { status: 400 })
  }

  try {
    const reaction = await savePinReaction({
      pinId,
      author: body.author,
      emoji: body.emoji,
    })

    if (body.author === 'Novia') {
      try {
        const [pin, names] = await Promise.all([getPinById(pinId), getRoleNames()])
        const message = reactionTelegramMessage({
          authorName: names.Novia,
          boardName: boardTitle(names),
          emoji: reaction.emoji,
          pinId,
          pinTitle: pin?.title,
        })
        logTelegramResult('reacción', await sendTelegram(message, pin?.image_url || undefined))
      } catch (notificationError) {
        console.error('[reactions] No se pudo preparar el aviso de Telegram:', notificationError)
      }
    }

    return NextResponse.json({ reaction })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo guardar la reacción' },
      { status: 500 },
    )
  }
}

export async function DELETE(req: Request) {
  const body = await readBody(req)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Petición inválida' }, { status: 400 })
  }

  const pinId = typeof body.pinId === 'string' ? body.pinId.trim() : ''
  if (!pinId) return NextResponse.json({ error: 'Falta el pin' }, { status: 400 })
  if (!isRole(body.author)) {
    return NextResponse.json({ error: 'El perfil no es válido' }, { status: 400 })
  }

  try {
    await removePinReaction(pinId, body.author)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo quitar la reacción' },
      { status: 500 },
    )
  }
}
