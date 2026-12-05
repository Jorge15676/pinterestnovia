'use client'
import { useState } from 'react'
import { useSWRConfig } from 'swr'
import { Role } from '../lib/types'

export default function ImportPinForm({ role }: { role: Role }) {
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const { mutate } = useSWRConfig()

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!url.trim()) return
    setLoading(true)
    setMessage('')
    try {
      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, author: role }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage(body.error || 'No se pudo importar el pin.')
        return
      }
      setUrl('')
      setMessage(body.existed ? 'Ese pin ya estaba en el tablón.' : 'Pin añadido al tablón.')
      await Promise.all([mutate('/api/pins'), mutate('/api/status')])
    } catch {
      setMessage('No se pudo conectar con el servidor.')
    } finally {
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-700"
      >
        + Añadir un pin
      </button>
    )
  }

  return (
    <form onSubmit={onSubmit} className="w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          autoFocus
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="Pega el enlace de un pin de Pinterest"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
          >
            {loading ? 'Añadiendo...' : 'Añadir'}
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              setMessage('')
            }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-500"
          >
            Cerrar
          </button>
        </div>
      </div>
      {message ? <p className="mt-2 text-xs text-slate-500">{message}</p> : null}
    </form>
  )
}
