"use client"
import { useState } from 'react'

export default function ImportForm() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: any) {
    e.preventDefault()
    if (!url) return
    setLoading(true)
    await fetch('/api/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    })
    setUrl('')
    setLoading(false)
  }

  return (
    <form onSubmit={onSubmit} className="flex gap-2">
      <input className="border p-1 rounded" placeholder="Pegar link de Pinterest" value={url} onChange={e => setUrl(e.target.value)} />
      <button className="px-3 py-1 bg-green-600 text-white rounded" disabled={loading}>Importar</button>
    </form>
  )
}
