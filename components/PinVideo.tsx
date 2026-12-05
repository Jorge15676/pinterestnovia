'use client'
import { useEffect, useRef, useState } from 'react'

export default function PinVideo({
  src,
  poster,
  pinUrl,
  className,
  preload = 'none',
}: {
  src: string
  poster?: string | null
  pinUrl?: string | null
  className: string
  preload?: 'none' | 'metadata' | 'auto'
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<{ destroy: () => void } | null>(null)
  const loadingRef = useRef(false)
  const sourceRef = useRef(src)
  const [playbackError, setPlaybackError] = useState(false)
  const [hlsLoading, setHlsLoading] = useState(false)
  const [usesHlsJs, setUsesHlsJs] = useState(false)
  const [hlsStarted, setHlsStarted] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    sourceRef.current = src
    setPlaybackError(false)
    setHlsLoading(false)
    hlsRef.current?.destroy()
    hlsRef.current = null
    loadingRef.current = false
    setHlsStarted(false)
    const useHlsJs = /\.m3u8(?:[?#]|$)/i.test(src) && !video.canPlayType('application/vnd.apple.mpegurl')
    setUsesHlsJs(useHlsJs)
    if (!useHlsJs) video.src = src

    return () => {
      hlsRef.current?.destroy()
      hlsRef.current = null
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [src])

  async function startHlsPlayback() {
    const video = videoRef.current
    if (!video || loadingRef.current || hlsRef.current) return

    loadingRef.current = true
    setHlsLoading(true)
    try {
      const { default: Hls } = await import('hls.js')
      if (videoRef.current !== video || sourceRef.current !== src) return
      if (!Hls.isSupported()) {
        setPlaybackError(true)
        return
      }

      const player = new Hls()
      hlsRef.current = player
      player.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal && sourceRef.current === src) {
          setPlaybackError(true)
          setHlsLoading(false)
        }
      })
      player.on(Hls.Events.MANIFEST_PARSED, () => {
        if (sourceRef.current !== src) return
        setHlsStarted(true)
        setHlsLoading(false)
        void video.play().catch(() => {})
      })
      player.attachMedia(video)
      player.loadSource(src)
    } catch {
      if (sourceRef.current === src) setPlaybackError(true)
    } finally {
      loadingRef.current = false
      if (sourceRef.current === src && !hlsRef.current) setHlsLoading(false)
    }
  }

  if (playbackError) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center gap-2 bg-slate-950 px-4 py-8 text-center text-sm text-white">
        <p>No se pudo reproducir este vídeo aquí.</p>
        {pinUrl ? (
          <a href={pinUrl} target="_blank" rel="noreferrer" className="font-semibold underline">
            Ver vídeo en Pinterest
          </a>
        ) : null}
      </div>
    )
  }

  return (
    <div className="relative">
      <video
        ref={videoRef}
        poster={poster || undefined}
        controls={!usesHlsJs || hlsStarted}
        playsInline
        preload={preload}
        onError={() => setPlaybackError(true)}
        aria-label="Reproducir vídeo del pin"
        className={className}
      />
      {usesHlsJs && !hlsStarted ? (
        <button
          type="button"
          onClick={() => void startHlsPlayback()}
          disabled={hlsLoading}
          aria-label="Reproducir vídeo"
          className="absolute inset-0 flex items-center justify-center bg-black/20 text-5xl text-white transition hover:bg-black/35 disabled:opacity-70"
        >
          ▶
        </button>
      ) : null}
    </div>
  )
}
