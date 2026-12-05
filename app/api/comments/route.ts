import { NextResponse } from 'next/server'
import { addComment, getRoleNames, listComments } from '../../../lib/data'
import { appLink, sendTelegram } from '../../../lib/notify'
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

  if (!pinId) return NextResponse.json({ error: 'Falta el pin' }, { status: 400 })
  if (!content) return NextResponse.json({ error: 'El comentario está vacío' }, { status: 400 })
  if (content.length > 3000) {
    return NextResponse.json({ error: 'El comentario es demasiado largo' }, { status: 400 })
  }

  try {
    if (parentId) {
      const comments = await listComments(pinId)
      if (!comments.some((comment) => comment.id === parentId)) parentId = null
    }

    const names = await getRoleNames()
    const comment = await addComment({ pinId, content, author, parentId })

    if (author === 'Novia') {
      const link = appLink(pinId)
      await sendTelegram(
        `Nueva respuesta de ${names.Novia} en ${boardTitle(names)}:\n"${content.slice(0, 180)}"${link ? `\n\n${link}` : ''}`,
      )
    }

    return NextResponse.json({ comment })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo guardar el comentario' },
      { status: 500 },
    )
  }
}
