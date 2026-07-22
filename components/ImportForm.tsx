"use client"
import { useState } from 'react'
import { useSWRConfig } from 'swr'

export default function ImportForm() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const { mutate } = useSWRConfig()

  async function onSubmit(e: any) {
    e.preventDefault()
    if (!url) return
    setLoading(true)
    setMessage('')

    try {
      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      })

      const body = await response.json().catch(() => ({}))

      if (!response.ok) {
        setMessage(body.error || 'No se pudo importar el enlace.')
        return
      }

      setUrl('')
      setMessage('Pin importado y añadido a la galería.')
      await Promise.all([
        mutate('/api/pins'),
        mutate('/api/pins?type=video'),
      ])
    } catch {
      setMessage('No se pudo conectar con el servidor.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          className="min-w-[280px] rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 outline-none ring-0 placeholder:text-slate-400 focus:border-violet-400"
          placeholder="Pegar link directo de Pinterest"
          value={url}
          onChange={e => setUrl(e.target.value)}
        />
        <button className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-60" disabled={loading}>
          {loading ? 'Importando...' : 'Importar'}
        </button>
      </div>
      {message ? <p className="text-xs text-slate-600">{message}</p> : null}
    </form>
  )
}
