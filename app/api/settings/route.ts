import { NextResponse } from 'next/server'
import { getRoleNames, saveRoleNames } from '../../../lib/data'
import type { RoleNames } from '../../../lib/types'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  try {
    const names = await getRoleNames()
    return NextResponse.json({ names })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudieron cargar los nombres' },
      { status: 500 },
    )
  }
}

export async function PUT(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Petición inválida' }, { status: 400 })
  }

  const rawNames = body?.names
  const names: RoleNames = {
    Novio: typeof rawNames?.Novio === 'string' ? rawNames.Novio.trim() : '',
    Novia: typeof rawNames?.Novia === 'string' ? rawNames.Novia.trim() : '',
  }
  if (!names.Novio || !names.Novia) {
    return NextResponse.json({ error: 'Escribe los dos nombres.' }, { status: 400 })
  }
  if (names.Novio.length > 24 || names.Novia.length > 24) {
    return NextResponse.json({ error: 'Cada nombre puede tener como máximo 24 caracteres.' }, { status: 400 })
  }
  if (names.Novio.toLocaleLowerCase() === names.Novia.toLocaleLowerCase()) {
    return NextResponse.json({ error: 'Usa dos nombres distintos para identificar los perfiles.' }, { status: 400 })
  }

  try {
    const saved = await saveRoleNames(names)
    return NextResponse.json({ names: saved })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudieron guardar los nombres' },
      { status: 500 },
    )
  }
}
