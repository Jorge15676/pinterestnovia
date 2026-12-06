'use client'
import { useEffect, useState, type FormEvent } from 'react'
import ImportPinForm from './ImportPinForm'
import { boardTitle } from '../lib/types'
import type { Role, RoleNames } from '../lib/types'

type Status = {
  backend?: 'supabase' | 'local'
  supabaseConfigured?: boolean
  supabaseError?: string
  telegramConfigured?: boolean
  syncConfigured?: boolean
  counts?: { pins: number; comments: number; lastPinAt: string | null }
}

export default function Header({
  role,
  roleNames,
  onChangeRole,
  onSaveNames,
  status,
  onSync,
  syncing,
  syncMessage,
  onRefresh,
}: {
  role: Role | ''
  roleNames: RoleNames
  onChangeRole: (role: Role) => void
  onSaveNames: (names: RoleNames) => Promise<void>
  status?: Status
  onSync: () => void
  syncing: boolean
  syncMessage: string
  onRefresh: () => void
}) {
  const [editingNames, setEditingNames] = useState(false)
  const [draftNames, setDraftNames] = useState(roleNames)
  const [savingNames, setSavingNames] = useState(false)
  const [nameError, setNameError] = useState('')
  const [shareLink, setShareLink] = useState('')
  const [shareMessage, setShareMessage] = useState('')

  useEffect(() => {
    if (!editingNames) setDraftNames(roleNames)
  }, [editingNames, roleNames])

  const counts = status?.counts
  const isLocal = status?.backend === 'local'
  const lastPin = counts?.lastPinAt
    ? new Date(counts.lastPinAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    : null

  async function saveNames(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSavingNames(true)
    setNameError('')
    try {
      await onSaveNames({
        Novio: draftNames.Novio.trim(),
        Novia: draftNames.Novia.trim(),
      })
      setEditingNames(false)
    } catch (error) {
      setNameError(error instanceof Error ? error.message : 'No se pudieron guardar los nombres.')
    } finally {
      setSavingNames(false)
    }
  }

  async function copyRoleLink(linkRole: Role) {
    const url = new URL(window.location.href)
    url.searchParams.delete('pin')
    url.searchParams.set('role', linkRole === 'Novia' ? 'covita' : 'jorge')
    const link = url.toString()
    setShareLink(link)
    setShareMessage('')

    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable')
      await navigator.clipboard.writeText(link)
      setShareMessage(`Enlace para ${roleNames[linkRole]} copiado.`)
    } catch {
      setShareMessage(`No se pudo copiar automáticamente. Mantén pulsado el enlace para copiarlo.`)
    }
  }

  return (
    <header className="rounded-[2rem] border border-white/80 bg-white/80 p-5 shadow-sm backdrop-blur-md sm:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-500">PINTEREST COMPARTIDO</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            {boardTitle(roleNames)}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Te amo con todo mi corazón, preciosa. No habrá más Pinterests olvidados.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${isLocal ? 'bg-amber-400' : 'bg-emerald-500'}`}
                aria-hidden
              />
              {isLocal ? 'Modo local (solo este dispositivo)' : 'En directo con Supabase'}
            </span>
            {typeof counts?.pins === 'number' ? <span>{counts.pins} pines</span> : null}
            {typeof counts?.comments === 'number' ? <span>{counts.comments} comentarios</span> : null}
            {lastPin ? <span>Último pin: {lastPin}</span> : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 xl:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1">
              <span className="px-2 text-xs font-medium text-slate-400">Comentar como</span>
              <button
                type="button"
                onClick={() => onChangeRole('Novio')}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                  role === 'Novio' ? 'bg-sky-600 text-white' : 'text-slate-500 hover:bg-sky-50'
                }`}
              >
                {roleNames.Novio}
              </button>
              <button
                type="button"
                onClick={() => onChangeRole('Novia')}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                  role === 'Novia' ? 'bg-rose-600 text-white' : 'text-slate-500 hover:bg-rose-50'
                }`}
              >
                {roleNames.Novia}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftNames(roleNames)
                setNameError('')
                setEditingNames((editing) => !editing)
              }}
              className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
            >
              {editingNames ? 'Cerrar nombres' : 'Cambiar nombres'}
            </button>
            <button
              type="button"
              onClick={() => void copyRoleLink('Novia')}
              className="rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              Enlace para {roleNames.Novia}
            </button>
            <button
              type="button"
              onClick={() => void copyRoleLink('Novio')}
              className="rounded-full border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
            >
              Enlace para {roleNames.Novio}
            </button>
          </div>

          {editingNames ? (
            <form
              onSubmit={saveNames}
              className="grid gap-3 rounded-2xl border border-violet-100 bg-violet-50/70 p-3 sm:grid-cols-2"
            >
              <label className="text-xs font-semibold text-sky-700">
                Perfil azul
                <input
                  autoFocus
                  value={draftNames.Novio}
                  maxLength={24}
                  onChange={(event) => setDraftNames((current) => ({ ...current, Novio: event.target.value }))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      event.currentTarget.form?.requestSubmit()
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-400"
                  aria-label="Nombre del perfil azul"
                />
              </label>
              <label className="text-xs font-semibold text-rose-700">
                Perfil rosa
                <input
                  value={draftNames.Novia}
                  maxLength={24}
                  onChange={(event) => setDraftNames((current) => ({ ...current, Novia: event.target.value }))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      event.currentTarget.form?.requestSubmit()
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-rose-100 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-rose-400"
                  aria-label="Nombre del perfil rosa"
                />
              </label>
              <div className="flex items-center justify-between gap-2 sm:col-span-2">
                <p className="text-xs text-slate-500">Pulsa Enter para guardar; los cambios se comparten.</p>
                <button
                  type="submit"
                  disabled={savingNames}
                  className="rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
                >
                  {savingNames ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
              {nameError ? <p role="alert" className="text-xs text-rose-600 sm:col-span-2">{nameError}</p> : null}
            </form>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
            >
              Actualizar vista
            </button>
            <button
              type="button"
              onClick={onSync}
              disabled={syncing}
              className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-60"
            >
              {syncing ? 'Sincronizando...' : 'Sincronizar tablero'}
            </button>
            {role ? <ImportPinForm role={role} /> : null}
          </div>
        </div>
      </div>

      {syncMessage ? (
        <p className="mt-3 rounded-xl bg-violet-50 px-3 py-2 text-xs text-violet-700">{syncMessage}</p>
      ) : null}

      {shareLink ? (
        <p role="status" className="mt-3 break-all rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          {shareMessage}{' '}
          <a href={shareLink} className="font-semibold text-violet-700 underline">
            {shareLink}
          </a>
        </p>
      ) : null}

      {isLocal ? (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
          Ahora mismo los datos se guardan solo en este dispositivo. Configura Supabase para compartir los cambios
          entre dispositivos.
        </p>
      ) : null}
    </header>
  )
}
