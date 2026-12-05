'use client'
import ImportPinForm from './ImportPinForm'
import { Role } from '../lib/types'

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
  onChangeRole,
  status,
  onSync,
  syncing,
  syncMessage,
  onRefresh,
}: {
  role: Role | ''
  onChangeRole: (role: Role) => void
  status?: Status
  onSync: () => void
  syncing: boolean
  syncMessage: string
  onRefresh: () => void
}) {
  const counts = status?.counts
  const isLocal = status?.backend === 'local'
  const lastPin = counts?.lastPinAt
    ? new Date(counts.lastPinAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    : null

  return (
    <header className="rounded-[2rem] border border-white/80 bg-white/80 p-5 shadow-sm backdrop-blur-md sm:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-500">Nuestro rincón</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Nuestro Tablón
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Todos los pines de nuestro tablero de Pinterest, con nuestros comentarios al lado. Se actualiza solo cada
            30 minutos.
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
                Novio
              </button>
              <button
                type="button"
                onClick={() => onChangeRole('Novia')}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                  role === 'Novia' ? 'bg-rose-600 text-white' : 'text-slate-500 hover:bg-rose-50'
                }`}
              >
                Novia
              </button>
            </div>
          </div>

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

      {isLocal ? (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
          Ahora mismo los datos se guardan solo en este dispositivo. Para que tu novia y tu veáis lo mismo, crea el
          proyecto de Supabase y pon las claves en <code>.env.local</code>. Lo tienes explicado en el README.
        </p>
      ) : null}
    </header>
  )
}
