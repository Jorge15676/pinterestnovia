import { NextResponse } from 'next/server'
import { getStatus } from '../../../lib/data'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  try {
    const status = await getStatus()
    return NextResponse.json(status)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo leer el estado' },
      { status: 500 },
    )
  }
}
