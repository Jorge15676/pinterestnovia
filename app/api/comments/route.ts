import { NextResponse } from 'next/server'
import { addComment, getPinById, getRoleNames, listComments } from '../../../lib/data'
import { commentTelegramMessage, logTelegramResult, sendTelegram } from '../../../lib/notify'
import { boardTitle, isRole } from '../../../lib/types'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const pinId = url.searchParams.get('pinId')
  if (!pinId) return NextResponse.json({ comments: [] })
  try {
    const comments = await listComments(pinId)
    return NextResponse.json({ comments })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudieron cargar los comentarios' },
      { status: 500 },
    )
  }
}

export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Peticion invalida' }, { status: 400 })
  }

  const pinId = typeof body?.pinId === 'string' ? body.pinId : ''
  const content = typeof body?.content === 'string' ? body.content.trim() : ''
  const author = isRole(body?.author) ? body.author : 'Novio'
  let parentId = typeof body?.parentId === 'string' && body.parentId ? body.parentId : null
  let parentContent: string | null = null

  if (!pinId) return NextResponse.json({ error: 'Falta el pin' }, { status: 400 })
  if (!content) return NextResponse.json({ error: 'El comentario está vacío' }, { status: 400 })
  if (content.length > 3000) {
    return NextResponse.json({ error: 'El comentario es demasiado largo' }, { status: 400 })
  }

  try {
    if (parentId) {
      const comments = await listComments(pinId)
      const parentComment = comments.find((comment) => comment.id === parentId)
      if (parentComment) parentContent = parentComment.content
      else parentId = null
    }

    const names = await getRoleNames()
    const comment = await addComment({ pinId, content, author, parentId })

    if (author === 'Novia') {
      try {
        const pin = await getPinById(pinId)
        const message = commentTelegramMessage({
          authorName: names.Novia,
          boardName: boardTitle(names),
          content,
          isReply: Boolean(parentId),
          parentContent,
          pinId,
          pinTitle: pin?.title,
        })
        logTelegramResult('comentario', await sendTelegram(message, pin?.image_url || undefined))
      } catch (notificationError) {
        console.error('[comments] No se pudo preparar el aviso de Telegram:', notificationError)
      }
    }

    return NextResponse.json({ comment })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo guardar el comentario' },
      { status: 500 },
    )
  }
}
