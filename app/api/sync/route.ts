import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST() {
  const token = (process.env.GITHUB_DISPATCH_TOKEN || '').trim()
  const repo = (process.env.GITHUB_REPO || '').trim()
  const workflow = (process.env.SYNC_WORKFLOW_FILE || 'sync-board.yml').trim()
  const ref = (process.env.GITHUB_REF || 'main').trim()

  if (!token || !repo) {
    return NextResponse.json({
      ok: false,
      configured: false,
      message:
        'La sincronización automática ya funciona cada 30 min. Para lanzarla ahora, configura GITHUB_DISPATCH_TOKEN y GITHUB_REPO.',
    })
  }

  try {
    const response = await fetch(
      `https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ref }),
      },
    )

    if (response.status !== 204) {
      const text = await response.text().catch(() => '')
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: `GitHub respondio ${response.status}. Revisa el token y el nombre del workflow. ${text.slice(0, 200)}`,
        },
        { status: 502 },
      )
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      message: 'Sincronización lanzada. Los pines nuevos apareceran en 1-2 minutos.',
    })
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: error instanceof Error ? error.message : 'No se pudo contactar con GitHub',
      },
      { status: 500 },
    )
  }
}
