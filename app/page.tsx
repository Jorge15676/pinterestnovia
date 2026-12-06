'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import useSWR from 'swr'
import Header from '../components/Header'
import MasonryGrid from '../components/MasonryGrid'
import PinPanel from '../components/PinPanel'
import RoleGate from '../components/RoleGate'
import { boardTitle, DEFAULT_ROLE_NAMES, isRole, roleFromShareLink } from '../lib/types'
import type { ReactionEmoji, Role, RoleNames } from '../lib/types'
import { DEFAULT_ROLE_COLORS, isRoleColors } from '../lib/profileColors'
import type { ProfileColor, RoleColors } from '../lib/profileColors'

const fetcher = async (url: string) => {
  const response = await fetch(url)
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || 'No se pudo cargar')
  return body
}

export default function Page() {
  const [role, setRole] = useState<Role | ''>('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState('')
  const initialPinResolved = useRef(false)

  const { data, isLoading, mutate: mutatePins } = useSWR('/api/pins', fetcher, {
    refreshInterval: 15_000,
    revalidateOnFocus: true,
  })
  const { data: status, mutate: mutateStatus } = useSWR('/api/status', fetcher, {
    refreshInterval: 30_000,
    revalidateOnFocus: true,
  })
  const { data: settings, mutate: mutateSettings } = useSWR('/api/settings', fetcher, {
    refreshInterval: 5000,
    revalidateOnFocus: true,
  })

  const pins = useMemo(() => {
    if (!Array.isArray(data?.pins)) return []
    return [...data.pins].sort((first, second) => {
      const firstPosition = first.board_position
      const secondPosition = second.board_position
      const firstHasPosition = Number.isInteger(firstPosition)
      const secondHasPosition = Number.isInteger(secondPosition)
      if (firstHasPosition && secondHasPosition && firstPosition !== secondPosition) {
        return firstPosition - secondPosition
      }
      if (firstHasPosition !== secondHasPosition) return firstHasPosition ? -1 : 1

      const firstDate = Date.parse(first.created_at || '')
      const secondDate = Date.parse(second.created_at || '')
      return (Number.isFinite(secondDate) ? secondDate : 0) - (Number.isFinite(firstDate) ? firstDate : 0)
    })
  }, [data])
  const roleNames: RoleNames = settings?.names || DEFAULT_ROLE_NAMES
  const roleColors: RoleColors = isRoleColors(settings?.colors) ? settings.colors : DEFAULT_ROLE_COLORS
  const selectedPin = useMemo(
    () => pins.find((pin: any) => pin.id === selectedId) || null,
    [pins, selectedId],
  )

  useEffect(() => {
    document.title = boardTitle(roleNames)
  }, [roleNames])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const linkedRole = roleFromShareLink(params.get('role'))
    if (linkedRole) {
      setRole(linkedRole)
      window.localStorage.setItem('spouseRole', linkedRole)
      return
    }

    const stored = window.localStorage.getItem('spouseRole')
    if (stored === 'Esposa') setRole('Novia')
    else if (stored === 'Marido') setRole('Novio')
    else if (isRole(stored)) setRole(stored)
  }, [])

  useEffect(() => {
    if (initialPinResolved.current || pins.length === 0) return
    initialPinResolved.current = true
    const params = new URLSearchParams(window.location.search)
    const fromUrl = params.get('pin')
    const match = fromUrl ? pins.find((pin: any) => pin.id === fromUrl) : null
    if (match) {
      setSelectedId(match.id)
      setMobilePanelOpen(true)
    } else {
      setSelectedId(pins[0].id)
    }
  }, [pins])

  function chooseRole(nextRole: Role) {
    setRole(nextRole)
    window.localStorage.setItem('spouseRole', nextRole)

    const params = new URLSearchParams(window.location.search)
    if (params.has('role')) {
      params.delete('role')
      const query = params.toString()
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
      window.history.replaceState(window.history.state, '', nextUrl)
    }
  }

  async function changeProfileColor(color: ProfileColor) {
    if (!role) return
    const colors = { ...roleColors, [role]: color }
    const response = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ colors }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || 'No se pudieron guardar los colores.')
    await mutateSettings((current) => (current ? { ...current, colors: body.colors } : current), false)
  }

  function selectPin(pin: any) {
    setSelectedId(pin.id)
    setMobilePanelOpen(true)
  }

  function closePanel() {
    setMobilePanelOpen(false)
    setSelectedId(null)
  }

  async function refresh() {
    await Promise.all([mutatePins(), mutateStatus()])
  }

  async function changeReaction(pinId: string, emoji: ReactionEmoji | null) {
    const response = await fetch('/api/reactions', {
      method: emoji ? 'POST' : 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinId, author: role || 'Novio', ...(emoji ? { emoji } : {}) }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || 'No se pudo actualizar la reacción.')
    await mutatePins()
  }

  async function saveNames(names: RoleNames) {
    const response = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ names }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || 'No se pudieron guardar los nombres.')
    await mutateSettings()
  }

  async function syncNow() {
    setSyncing(true)
    setSyncMessage('')
    try {
      const response = await fetch('/api/sync', { method: 'POST' })
      const body = await response.json().catch(() => ({}))
      if (!response.ok || body.ok === false) {
        setSyncMessage(body.error || body.message || 'No se pudo lanzar la sincronizacion.')
        return
      }
      setSyncMessage(body.message || 'Sincronización lanzada. Los pines nuevos apareceran en 1-2 minutos.')
      window.setTimeout(refresh, 25_000)
      window.setTimeout(refresh, 70_000)
    } catch {
      setSyncMessage('No se pudo conectar con el servidor.')
    } finally {
      setSyncing(false)
    }
  }

  return (
    <main className="pb-10">
      <RoleGate role={role} roleNames={roleNames} roleColors={roleColors} onSelect={chooseRole} />

      <Header
        role={role}
        roleNames={roleNames}
        roleColors={roleColors}
        onChangeRole={chooseRole}
        onChangeProfileColor={changeProfileColor}
        onSaveNames={saveNames}
        status={status}
        onSync={syncNow}
        syncing={syncing}
        syncMessage={syncMessage}
        onRefresh={refresh}
      />

      {isLoading && pins.length === 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-64 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : null}

      {!isLoading && pins.length === 0 ? (
        <div className="mt-5 rounded-[2rem] border border-dashed border-slate-200 bg-white/70 px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-violet-100 text-2xl">
            📌
          </div>
          <h2 className="text-lg font-semibold text-slate-800">Todavía no hay pines</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Pulsa <strong>Sincronizar tablero</strong> para traer pines nuevos o añade uno con su enlace.
          </p>
        </div>
      ) : null}

      {pins.length > 0 ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
          <section aria-label="Galería de pines">
            <MasonryGrid
              items={pins}
              selectedId={selectedId}
              role={role || 'Novio'}
              roleNames={roleNames}
              roleColors={roleColors}
              onSelect={selectPin}
              onReact={changeReaction}
            />
          </section>

          <aside className="hidden lg:sticky lg:top-4 lg:block lg:self-start">
            <PinPanel
              pin={selectedPin}
              role={role || 'Novio'}
              roleNames={roleNames}
              roleColors={roleColors}
              onClose={closePanel}
              onDeleted={closePanel}
            />
          </aside>
        </div>
      ) : null}

      {mobilePanelOpen && selectedPin ? (
        <div className="fixed inset-0 z-50 bg-slate-950/60 p-2 backdrop-blur-sm lg:hidden">
          <div className="mx-auto h-full max-w-lg">
            <PinPanel
              fill
              pin={selectedPin}
              role={role || 'Novio'}
              roleNames={roleNames}
              roleColors={roleColors}
              onClose={closePanel}
              onDeleted={closePanel}
            />
          </div>
        </div>
      ) : null}

      <footer className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
        <span>
          {'si lees esto, que sepas que te amo muchísimo y eres la mejor novia que podría pedir en mil vidas ranita, gracias por ser mi pareja cangreja, gatito y mil animales más que nos quedan por descubrir en pareja, te amo persona favorita.<3'}
        </span>
      </footer>
    </main>
  )
}
