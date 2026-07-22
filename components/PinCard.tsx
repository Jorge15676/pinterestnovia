"use client"
import { useState } from 'react'
import PinModal from './PinModal'

export default function PinCard({ pin }: { pin: any }) {
  const [open, setOpen] = useState(false)
  const src = pin.media_url || pin.image_url || ''
  const isVideo = pin.type === 'video' || /\.(mp4|webm|mov|ogg|m4v)$/i.test(src)
  const canPlayNatively = /\.(mp4|webm|mov|ogg|m4v)$/i.test(src)
  const poster = pin.image_url || src

  return (
    <>
      <div
        onClick={() => setOpen(true)}
        className="card-glow overflow-hidden rounded-2xl border border-white/70 bg-white/80 backdrop-blur-sm cursor-pointer transition duration-200 hover:-translate-y-1 hover:shadow-xl"
      >
        <div className="relative aspect-[4/5] bg-slate-100">
          {isVideo && canPlayNatively ? (
            <video
              src={src}
              poster={poster}
              controls
              muted
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              src={poster}
              alt={pin.title || ''}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.01]"
            />
          )}

          {isVideo && !canPlayNatively && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/10">
              <div className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white shadow-lg backdrop-blur-sm">
                <span className="text-base leading-none">▶</span>
                <span>Video</span>
              </div>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />
        </div>
      </div>

      {open && <PinModal pin={pin} onClose={() => setOpen(false)} />}
    </>
  )
}
