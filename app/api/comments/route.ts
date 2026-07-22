import { NextResponse } from 'next/server'
import { supabaseServer } from '../../../lib/supabaseClient'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const pinId = url.searchParams.get('pinId')
  if (!pinId) return NextResponse.json({ comments: [] })
  const sb = supabaseServer()
  const { data, error } = await sb.from('comments').select('*').eq('pin_id', pinId).order('created_at', { ascending: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ comments: data })
}

export async function POST(req: Request) {
  const body = await req.json()
  const { pinId, content, author, author_team } = body
  if (!pinId || !content) return NextResponse.json({ error: 'invalid' }, { status: 400 })

  const sb = supabaseServer()
  const commentPayload: any = {
    pin_id: pinId,
    content,
  }

  if (author) commentPayload.author = author
  if (author_team) commentPayload.author_team = author_team

  const candidates: any[] = [
    { ...commentPayload },
    { pin_id: pinId, content, author_team },
    { pin_id: pinId, content, author },
    { pin_id: pinId, content },
  ]

  let result: any = null
  let usedPayload: any = null

  for (const payload of candidates) {
    const cleanedPayload = Object.fromEntries(
      Object.entries(payload).filter(([, value]) => value !== undefined && value !== null && value !== '')
    )

    result = await sb.from('comments').insert([cleanedPayload])
    usedPayload = cleanedPayload

    if (!result.error) break

    if (!/column/i.test(result.error.message)) {
      break
    }
  }

  if (result.error) return NextResponse.json({ error: result.error.message }, { status: 500 })

  const comment = result.data && Array.isArray(result.data) && result.data[0] ? result.data[0] : usedPayload
  return NextResponse.json({ comment })
}
