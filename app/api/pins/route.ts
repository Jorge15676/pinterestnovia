import { NextResponse } from 'next/server'
import { deletePin, listPins } from '../../../lib/data'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const type = url.searchParams.get('type')
  try {
    const pins = await listPins(type)
    return NextResponse.json({ pins })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudieron cargar los pines' },
      { status: 500 },
    )
  }
}

export async function DELETE(req: Request) {
  const url = new URL(req.url)
  const id = url.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Falta el id del pin' }, { status: 400 })
  try {
    await deletePin(id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo quitar el pin' },
      { status: 500 },
    )
  }
}
