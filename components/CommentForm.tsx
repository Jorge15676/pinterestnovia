"use client"
import { useEffect, useState } from 'react'
import { useSWRConfig } from 'swr'

export default function CommentForm({ pinId }: { pinId: string }) {
  const [text, setText] = useState('')
  const [role, setRole] = useState('Marido')
  const [loading, setLoading] = useState(false)
  const { mutate } = useSWRConfig()

  useEffect(() => {
    const storedRole = window.sessionStorage.getItem('spouseRole')
    if (storedRole) {
      setRole(storedRole)
    }

    const handleRoleChanged = (event: any) => {
      if (event?.detail) {
        setRole(event.detail)
      }
    }

    window.addEventListener('spouseRoleChanged', handleRoleChanged)
    return () => window.removeEventListener('spouseRoleChanged', handleRoleChanged)
  }, [])

  const [errorMessage, setErrorMessage] = useState('')

  async function submit(e: any) {
    e.preventDefault()
    if (!text) return
    setLoading(true)
    setErrorMessage('')
    const storedRole = window.sessionStorage.getItem('spouseRole') || role

    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinId, content: text, author: storedRole, author_team: storedRole })
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        setErrorMessage(body.error || 'No se pudo enviar el comentario.')
      } else {
        setText('')
        mutate(`/api/comments?pinId=${pinId}`)
      }
    } catch (error) {
      setErrorMessage('No se pudo conectar con el servidor. Intenta otra vez.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-3">
      <textarea
        className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-700 shadow-sm outline-none ring-0 focus:border-violet-400"
        rows={3}
        placeholder="Escribe tu comentario..."
        value={text}
        onChange={e => setText(e.target.value)}
      />
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Comentando como {role}</span>
        <button type="submit" className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-60" disabled={loading}>
          {loading ? 'Enviando...' : 'Enviar comentario'}
        </button>
      </div>
    </form>
  )
}
