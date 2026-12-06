'use client'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { getPinVideoSource, isVideoPin } from '../lib/images'
import { isRole, QUICK_REACTION_EMOJIS } from '../lib/types'
import type { Pin, ReactionEmoji, Role, RoleNames } from '../lib/types'
import { PROFILE_COLOR_STYLES } from '../lib/profileColors'
import type { RoleColors } from '../lib/profileColors'
import PinVideo from './PinVideo'

const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false })

export default function PinCard({
  pin,
  selected,
  role,
  roleNames,
  roleColors,
  onSelect,
  onReact,
}: {
  pin: Pin
  selected?: boolean
  role: Role
  roleNames: RoleNames
  roleColors: RoleColors
  onSelect?: (pin: Pin) => void
  onReact: (pinId: string, emoji: ReactionEmoji | null) => Promise<void>
}) {
  const [broken, setBroken] = useState(false)
  const [loadedImageSrc, setLoadedImageSrc] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [reactionError, setReactionError] = useState('')
  const pickerRef = useRef<HTMLDivElement>(null)
  const pickerToggleRef = useRef<HTMLButtonElement>(null)
  const src = pin.image_url || pin.media_url || ''
  const imageLoaded = loadedImageSrc === src
  const imageReady = broken || !src || imageLoaded
  const videoSrc = getPinVideoSource(pin)
  const isVideo = isVideoPin(pin)
  const count = Number(pin.comment_count || 0)
  const reactions = pin.reactions || []
  const myReaction = reactions.find((reaction) => reaction.author === role)
  const addedByName = isRole(pin.added_by) ? roleNames[pin.added_by] : null
  const addedByStyle = isRole(pin.added_by) ? PROFILE_COLOR_STYLES[roleColors[pin.added_by]] : null
  const addedByBadge = addedByName ? (
    <span
      title={`Añadido por ${addedByName}`}
      aria-label={`Añadido por ${addedByName}`}
      className={`max-w-28 truncate rounded-full border border-white/70 px-2 py-1 text-[10px] font-semibold shadow-sm backdrop-blur-sm ${addedByStyle?.addedByBadge}`}
    >
      {addedByName}
    </span>
  ) : null
  const reactionBubbles = (
    <div
      className={`pointer-events-none absolute inset-x-2 ${isVideo ? 'bottom-12' : 'bottom-2'} z-20 flex items-end justify-between gap-2`}
      aria-label="Reacciones del pin"
      role="group"
    >
      {(['Novio', 'Novia'] as const).map((author) => {
        const reaction = reactions.find((item) => item.author === author)
        const authorStyle = PROFILE_COLOR_STYLES[roleColors[author]]
        if (!reaction) {
          return <span key={author} aria-hidden="true" className="h-12 w-12" />
        }
        return (
          <span
            key={author}
            title={`${roleNames[author]}: ${reaction.emoji}`}
            aria-label={`Reacción de ${roleNames[author]}: ${reaction.emoji}`}
            className="relative flex h-12 w-12 items-center justify-center"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 border-white text-3xl leading-none shadow-lg ${authorStyle.reaction}`}
            >
              {reaction.emoji}
            </span>
            <span
              aria-hidden="true"
              className={`absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-white text-[10px] font-bold text-white ${authorStyle.reactionAuthor}`}
            >
              {author === 'Novio' ? 'J' : 'C'}
            </span>
          </span>
        )
      })}
    </div>
  )

  useEffect(() => {
    setBroken(false)
  }, [src])

  useEffect(() => {
    if (!pickerOpen) return

    function closeOnOutsideClick(event: PointerEvent) {
      const target = event.target
      if (!(target instanceof Node)) return
      if (pickerRef.current?.contains(target) || pickerToggleRef.current?.contains(target)) return
      setPickerOpen(false)
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setPickerOpen(false)
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [pickerOpen])

  async function chooseReaction(emoji: ReactionEmoji) {
    setSaving(true)
    setReactionError('')
    try {
      await onReact(pin.id, myReaction?.emoji === emoji ? null : emoji)
      setPickerOpen(false)
    } catch (error) {
      setReactionError(error instanceof Error ? error.message : 'No se pudo guardar la reacción.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <article
      className={`card-glow group relative w-full overflow-hidden rounded-2xl border bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-xl ${
        selected ? 'border-violet-400 ring-2 ring-violet-400' : 'border-white/80'
      }`}
    >
      {videoSrc ? (
        <div className="relative bg-black">
          <PinVideo
            src={videoSrc}
            poster={pin.image_url}
            pinUrl={pin.source_url}
            className="aspect-[4/5] w-full bg-black object-contain"
          />
          <div className="pointer-events-none absolute left-2 top-2 z-10 flex items-center gap-1.5">
            <span className="rounded-full bg-black/60 px-2 py-1 text-[11px] font-semibold text-white">
              Vídeo
            </span>
            {addedByBadge}
          </div>
          <button
            type="button"
            onClick={() => onSelect?.(pin)}
            aria-label={`Abrir comentarios del pin: ${pin.title || 'Pin de Pinterest'}`}
            className="absolute right-2 top-2 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm"
          >
            Comentar · {count}
          </button>
          {reactionBubbles}
        </div>
      ) : (
        <div>
          <button
            type="button"
            onClick={() => onSelect?.(pin)}
            className="relative block w-full cursor-pointer bg-slate-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500"
            aria-label={`Abrir pin: ${pin.title || 'Pin de Pinterest'}`}
          >
            {broken || !src ? (
              <div className="flex aspect-[4/5] flex-col items-center justify-center bg-gradient-to-br from-violet-100 via-rose-50 to-sky-100 p-4 text-center">
                <span className="text-sm font-semibold text-slate-600">{pin.title || 'Pin de Pinterest'}</span>
                <span className="mt-2 text-xs text-slate-500">La imagen no está disponible</span>
              </div>
            ) : (
              <div className="relative w-full">
                {!imageLoaded ? <div className="aspect-[4/5] animate-pulse bg-slate-200" /> : null}
                <img
                  src={src}
                  alt={pin.title || 'Pin de Pinterest'}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onLoad={() => setLoadedImageSrc(src)}
                  onError={() => setBroken(true)}
                  className={`h-auto w-full object-cover transition duration-300 group-hover:scale-[1.01] ${
                    imageLoaded ? 'relative' : 'absolute inset-0 opacity-0'
                  }`}
                />
              </div>
            )}

            {imageReady ? (
              <>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />

                {reactionBubbles}

                <div className="absolute bottom-2 left-1/2 z-30 -translate-x-1/2 opacity-0 transition group-hover:opacity-100">
                  <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
                    Comentar · {count}
                  </span>
                </div>
              </>
            ) : null}
          </button>
          {!isVideo && (broken || !src) && pin.source_url ? (
            <a
              href={pin.source_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
            >
              Abrir en Pinterest
            </a>
          ) : null}
          {isVideo && pin.source_url ? (
            <a
              href={pin.source_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
            >
              ▶ Ver vídeo en Pinterest
            </a>
          ) : null}
        </div>
      )}
      {isVideo || addedByBadge ? (
        <div className="pointer-events-none absolute left-2 top-2 z-10 flex items-center gap-1.5">
          {isVideo ? (
            <span className="rounded-full bg-black/60 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              Vídeo
            </span>
          ) : null}
          {addedByBadge}
        </div>
      ) : null}

      {imageReady || isVideo ? <div className="space-y-2 px-2.5 py-2">
        {reactions.length === 0 ? (
          <p className="flex min-h-7 items-center justify-center text-[11px] text-slate-400">Sin reacciones</p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-1" role="group" aria-label={`Reacciones rápidas de ${roleNames[role]}`}>
          <div className="flex min-w-0 flex-wrap items-center gap-0.5">
            {QUICK_REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => void chooseReaction(emoji)}
                disabled={saving}
                aria-label={
                  myReaction?.emoji === emoji
                    ? `Quitar reacción ${emoji}`
                    : `Reaccionar como ${roleNames[role]} con ${emoji}`
                }
                aria-pressed={myReaction?.emoji === emoji}
                className={`shrink-0 rounded-full px-1 py-1 text-base transition hover:bg-violet-100 disabled:opacity-50 ${
                  myReaction?.emoji === emoji ? PROFILE_COLOR_STYLES[roleColors[role]].selectedReaction : ''
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <button
            ref={pickerToggleRef}
            type="button"
            onClick={() => setPickerOpen((open) => !open)}
            disabled={saving}
            aria-label={`Ver todos los emojis para ${roleNames[role]}`}
            aria-expanded={pickerOpen}
            title="Más reacciones"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
          >
            <span aria-hidden="true" className="text-base leading-none">+</span>
          </button>
        </div>

        {pickerOpen ? (
          <div
            ref={pickerRef}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
              <span className="text-xs font-semibold text-slate-600">Todos los emojis · {roleNames[role]}</span>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Cerrar selector de emojis"
                className="rounded-full px-2 py-1 text-slate-500 transition hover:bg-slate-100"
              >
                ✕
              </button>
            </div>
            <EmojiPicker
              onEmojiClick={(emojiData) => void chooseReaction(emojiData.emoji)}
              width="100%"
              height={300}
              lazyLoadEmojis
            />
          </div>
        ) : null}

        {reactionError ? (
          <p role="alert" className="text-xs text-rose-600">
            {reactionError}
          </p>
        ) : null}
      </div> : null}
    </article>
  )
}
