import { NextResponse } from 'next/server'
import { supabaseServer } from '../../../lib/supabaseClient'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const type = url.searchParams.get('type')
  const sb = supabaseServer()
  let query = sb.from('pins').select('*').order('created_at', { ascending: false })

  if (type) query = query.eq('type', type)

  let { data, error } = await query

  if (!error) {
    const hiddenResult = await sb.from('hidden_pins').select('source_url, pin_id')
    if (!hiddenResult.error && Array.isArray(hiddenResult.data) && hiddenResult.data.length > 0) {
      const hiddenIds = new Set(hiddenResult.data.map((row: any) => row.pin_id).filter(Boolean))
      const hiddenSources = new Set(hiddenResult.data.map((row: any) => row.source_url).filter(Boolean))
      data = (data || []).filter((pin: any) => !hiddenIds.has(pin.id) && !hiddenSources.has(pin.source_url))
    }
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ pins: data })
}

export async function DELETE(req: Request) {
  const url = new URL(req.url)
  const id = url.searchParams.get('id')
  const sourceUrl = url.searchParams.get('source_url')

  if (!id) return NextResponse.json({ error: 'missing id' }, { status: 400 })

  const sb = supabaseServer()
  const payload: any = { pin_id: id }
  if (sourceUrl) payload.source_url = sourceUrl

  const result = await sb.from('hidden_pins').upsert([payload], { onConflict: 'source_url' })

  if (result.error) {
    return NextResponse.json({ ok: true, warning: result.error.message })
  }

  return NextResponse.json({ ok: true })
}
