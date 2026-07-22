"use client"
import { useState } from 'react'
import CommentList from './CommentList'
import CommentForm from './CommentForm'
import { useSWRConfig } from 'swr'

export default function PinModal({ pin, onClose }: any) {
  const [deleting, setDeleting] = useState(false)
  const { mutate } = useSWRConfig()
  const src = pin.media_url || pin.image_url || ''
  const isVideo = pin.type === 'video' || /\.(mp4|webm|mov|ogg|m4v)$/i.test(src)
  const canPlayNatively = /\.(mp4|webm|mov|ogg|m4v)$/i.test(src)
  const poster = pin.image_url || src

  async function deletePin() {
    const ok = window.confirm('¿Quitar este pin? No volverá a mostrarse.')
    if (!ok) return

    setDeleting(true)
    try {
      const response = await fetch(`/api/pins?id=${pin.id}&source_url=${encodeURIComponent(pin.source_url || '')}`, { method: 'DELETE' })
      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        alert(body.error || 'No se pudo quitar el pin.')
        return
      }

      const hidden = JSON.parse(window.localStorage.getItem('hiddenPins') || '[]')
      const nextHidden = Array.from(new Set([...hidden, pin.source_url || pin.id].filter(Boolean)))
      window.localStorage.setItem('hiddenPins', JSON.stringify(nextHidden))
      window.dispatchEvent(new CustomEvent('hiddenPinsChanged'))

      await mutate('/api/pins')
      await mutate('/api/pins?type=video')
      onClose()
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-3">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] overflow-auto rounded-3xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-slate-700">Vista detallada</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-sm text-rose-700 hover:bg-rose-100 disabled:opacity-60"
              onClick={deletePin}
              disabled={deleting}
            >
              {deleting ? 'Quitando...' : 'Quitar pin'}
            </button>
            <button className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-600 hover:bg-slate-100" onClick={onClose}>Cerrar ✕</button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <div className="overflow-hidden rounded-2xl bg-slate-100">
            <div className="relative mx-auto aspect-[4/5] max-h-[70vh] w-full">
              {isVideo && canPlayNatively ? (
                <video
                  src={src}
                  poster={poster}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-contain bg-black"
                />
              ) : (
                <img src={poster} alt={pin.title || ''} className="h-full w-full object-contain bg-slate-100" />
              )}

              {isVideo && !canPlayNatively && (
                <div className="absolute inset-x-0 bottom-0 flex justify-center p-4">
                  <div className="flex flex-col items-center gap-2 rounded-2xl bg-black/70 px-4 py-3 text-sm font-semibold text-white shadow-lg backdrop-blur-sm sm:flex-row sm:rounded-full">
                    <span>Video de Pinterest: abre el pin original para verlo mejor</span>
                    {pin.source_url ? (
                      <a
                        href={pin.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-900 transition hover:bg-slate-100"
                      >
                        Abrir pin
                      </a>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          </div>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-800">Comentarios</h3>
              <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700">Marido / Esposa</span>
            </div>
            <CommentList pinId={pin.id} />
            <CommentForm pinId={pin.id} />
          </section>
        </div>
      </div>
    </div>
  )
}
