'use client'
import { useState } from 'react'
import { useSWRConfig } from 'swr'
import CommentThread from './CommentThread'
import { isVideoUrl } from '../lib/images'
import type { Role } from '../lib/types'

export default function PinPanel({
  pin,
  role,
  onClose,
  onDeleted,
  fill,
}: {
  pin: any | null
  role: Role
  onClose: () => void
  onDeleted: (id: string) => void
  fill?: boolean
}) {
  const [deleting, setDeleting] = useState(false)
  const { mutate } = useSWRConfig()

  if (!pin) {
    return (
      <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-[2rem] border border-dashed border-slate-200 bg-white/70 p-8 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-violet-100 text-xl">💬</div>
        <p className="text-sm font-semibold text-slate-700">Elige un pin</p>
        <p className="mt-1 max-w-[220px] text-xs leading-5 text-slate-400">
          Toca cualquier pin de la galería para verlo grande y comentar con tu pareja.
        </p>
      </div>
    )
  }

  const media = pin.media_url || pin.image_url || ''
  const poster = pin.image_url || media
  const video = pin.type === 'video' && isVideoUrl(pin.media_url)

  async function deletePin() {
    const confirmed = window.confirm('¿Quitar este pin del tablón? Se ocultara para los dos.')
    if (!confirmed) return
    setDeleting(true)
    try {
      const response = await fetch(`/api/pins?id=${encodeURIComponent(pin.id)}`, { method: 'DELETE' })
      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        window.alert(body.error || 'No se pudo quitar el pin.')
        return
      }
      await Promise.all([mutate('/api/pins'), mutate('/api/status')])
      onDeleted(pin.id)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-sm ${
        fill ? 'h-full' : 'max-h-[calc(100vh-2rem)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-500">Detalle del pin</p>
          <p className="text-sm font-semibold text-slate-700">Comentarios de los dos</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-50"
        >
          Cerrar
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="relative bg-slate-950/5">
          {video ? (
            <video
              src={media}
              poster={poster}
              controls
              playsInline
              preload="metadata"
              className="max-h-[34vh] w-full bg-black object-contain"
            />
          ) : (
            <img
              src={poster}
              alt={pin.title || 'Pin de Pinterest'}
              referrerPolicy="no-referrer"
              className="max-h-[34vh] w-full object-contain"
            />
          )}
        </div>

        <div className="border-b border-slate-100 px-4 py-4">
          {pin.title ? <h2 className="text-base font-semibold text-slate-800">{pin.title}</h2> : null}
          <div className={`${pin.title ? 'mt-3' : ''} flex flex-wrap items-center gap-2`}>
            {pin.source_url ? (
              <a
                href={pin.source_url}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
              >
                Ver en Pinterest
              </a>
            ) : null}
            <button
              type="button"
              onClick={deletePin}
              disabled={deleting}
              className="rounded-full border border-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-50 disabled:opacity-50"
            >
              {deleting ? 'Quitando...' : 'Quitar pin'}
            </button>
            {pin.added_by ? (
              <span className="text-[11px] text-slate-400">Añadido por {pin.added_by}</span>
            ) : null}
          </div>
        </div>

        <section className="px-4 py-4">
          <h3 className="mb-1 text-sm font-semibold text-slate-800">Comentarios</h3>
          <CommentThread pinId={pin.id} role={role} />
        </section>
      </div>
    </div>
  )
}
