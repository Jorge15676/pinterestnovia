"use client"

import useSWR from 'swr'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import MasonryGrid from '../../components/MasonryGrid'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function VideosPage() {
  const [hiddenPins, setHiddenPins] = useState<string[]>([])
  const { data } = useSWR('/api/pins?type=video', fetcher, { refreshInterval: 15000 })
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
      <header className="mb-6 rounded-3xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur-sm sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-violet-600">Solo videos</p>
          <h1 className="text-3xl font-semibold text-slate-800">Biblioteca de videos</h1>
          <p className="mt-1 text-sm text-slate-600">Todos los pines marcados como video, listos para ver en una sola página.</p>
        </div>

        <Link href="/" className="mt-4 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:mt-0">
          Volver a la galería
        </Link>
      </header>

      <MasonryGrid items={visiblePins} />
    </main>
  )
}