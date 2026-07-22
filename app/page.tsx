"use client"
import useSWR from 'swr'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import MasonryGrid from '../components/MasonryGrid'
import ImportForm from '../components/ImportForm'
import SpousePrompt from '../components/SpousePrompt'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function Page() {
  const [role, setRole] = useState('')
  const [hiddenPins, setHiddenPins] = useState<string[]>([])
  const { data } = useSWR('/api/pins', fetcher, { refreshInterval: 15000 })
  const pins = data?.pins || []

  useEffect(() => {
    const loadHidden = () => {
      try {
        setHiddenPins(JSON.parse(window.localStorage.getItem('hiddenPins') || '[]'))
      } catch {
        setHiddenPins([])
      }
    }

    loadHidden()
    window.addEventListener('hiddenPinsChanged', loadHidden)
    return () => window.removeEventListener('hiddenPinsChanged', loadHidden)
  }, [])

  const visiblePins = pins.filter((pin: any) => !hiddenPins.includes(pin.source_url || pin.id))

  return (
    <main className="pb-8">
      <SpousePrompt onSelect={setRole} />

      <header className="mb-6 rounded-3xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-sm sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-violet-600">Galería privada</p>
          <h1 className="text-3xl font-semibold text-slate-800">Nuestro Tablón</h1>
          <p className="mt-1 text-sm text-slate-600">Todo el contenido importado desde Pinterest, con comentarios y videos separados por tipo.</p>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-0">
          <Link href="/videos" className="rounded-full border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100">
            Ver videos
          </Link>
          <ImportForm />
        </div>
      </header>

      <MasonryGrid items={visiblePins} />
    </main>
  )
}
