import { NextResponse } from 'next/server'
import { getRoleColors, getRoleNames, saveRoleColors, saveRoleNames } from '../../../lib/data'
import { isProfileColor } from '../../../lib/profileColors'
import type { RoleNames } from '../../../lib/types'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  try {
    const [names, colors] = await Promise.all([getRoleNames(), getRoleColors()])
    return NextResponse.json({ names, colors })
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

  if (body?.colors !== undefined) {
    const rawColors = body.colors
    if (!isProfileColor(rawColors?.Novio) || !isProfileColor(rawColors?.Novia)) {
      return NextResponse.json({ error: 'Selecciona un color válido para cada perfil.' }, { status: 400 })
    }

    try {
      const colors = await saveRoleColors({ Novio: rawColors.Novio, Novia: rawColors.Novia })
      return NextResponse.json({ colors })
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'No se pudieron guardar los colores' },
        { status: 500 },
      )
    }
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
