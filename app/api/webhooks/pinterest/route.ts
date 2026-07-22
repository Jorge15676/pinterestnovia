import { NextResponse } from 'next/server'
import { supabaseServer } from '../../../../lib/supabaseClient'

export async function POST(req: Request) {
  const secret = req.headers.get('x-webhook-secret') || ''
  if (process.env.PINTEREST_WEBHOOK_SECRET && secret !== process.env.PINTEREST_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  // Pinterest webhook payloads vary; try to read common fields
  const title = body?.title || body?.data?.title || 'Pin'
  const source = body?.url || body?.data?.url || body?.data?.link || ''
  const image = body?.image || body?.media?.images?.['236x'] || body?.data?.image || null
  const duration = body?.duration || body?.data?.duration || null
  const video =
    body?.video ||
    body?.media?.videos?.[0]?.url ||
    body?.media?.videos?.[0]?.src ||
    body?.data?.video ||
    body?.data?.media?.videos?.[0]?.url ||
    body?.data?.media?.videos?.[0]?.src ||
    null
  const type = video ? 'video' : 'image'

  const sb = supabaseServer()
  const { data, error } = await sb
    .from('pins')
    .insert([{ title, image_url: image, media_url: video || image, type, source_url: source, duration, raw_data: body }])
    .select()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const pin = Array.isArray(data) ? data[0] : null
  return NextResponse.json({ ok: true, pin })
}
