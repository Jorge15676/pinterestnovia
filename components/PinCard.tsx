'use client'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import { isVideoUrl } from '../lib/images'
import { QUICK_REACTION_EMOJIS } from '../lib/types'
import type { Pin, ReactionEmoji, Role } from '../lib/types'

const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false })

export default function PinCard({
  pin,
  selected,
  role,
  onSelect,
  onReact,
}: {
  pin: Pin
  selected?: boolean
  role: Role
  onSelect?: (pin: Pin) => void
  onReact: (pinId: string, emoji: ReactionEmoji | null) => Promise<void>
}) {
  const [broken, setBroken] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [reactionError, setReactionError] = useState('')
  const src = pin.image_url || pin.media_url || ''
  const isVideo = pin.type === 'video' || isVideoUrl(pin.media_url)
  const count = Number(pin.comment_count || 0)
  const reactions = pin.reactions || []
  const myReaction = reactions.find((reaction) => reaction.author === role)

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
      <button
        type="button"
        onClick={() => onSelect?.(pin)}
        className="relative block w-full cursor-pointer bg-slate-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500"
        aria-label={`Abrir pin: ${pin.title || 'Pin de Pinterest'}`}
      >
        {broken || !src ? (
          <div className="flex aspect-[4/5] items-center justify-center bg-gradient-to-br from-violet-100 via-rose-50 to-sky-100 p-4 text-center text-xs font-medium text-slate-500">
            {pin.title || 'Pin de Pinterest'}
          </div>
        ) : (
          <img
            src={src}
            alt={pin.title || 'Pin de Pinterest'}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
            className="h-auto w-full object-cover transition duration-300 group-hover:scale-[1.01]"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />

        <div className="absolute left-2 top-2 flex gap-1.5">
          {isVideo ? (
            <span className="rounded-full bg-black/60 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              Video
            </span>
          ) : null}
        </div>

        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between opacity-0 transition group-hover:opacity-100">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
            Comentar
          </span>
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
            🤍 {count}
          </span>
        </div>
      </button>

      <div className="space-y-2 px-2.5 py-2">
        <div className="flex min-h-7 items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" aria-label="Reacciones del pin">
            {(['Novio', 'Novia'] as const).map((author) => {
              const reaction = reactions.find((item) => item.author === author)
              if (!reaction) return null
              return (
                <span
                  key={author}
                  title={`${author}: ${reaction.emoji}`}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${
                    author === 'Novio' ? 'bg-sky-50 text-sky-700' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  <span>{author}</span>
                  <span>{reaction.emoji}</span>
                </span>
              )
            })}
            {reactions.length === 0 ? (
              <span className="text-[11px] text-slate-400">Sin reacciones</span>
            ) : null}
          </div>

        </div>

        <div className="flex items-center justify-between gap-1" role="group" aria-label={`Reacciones rápidas de ${role}`}>
          <div className="flex items-center gap-0.5">
            {QUICK_REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => void chooseReaction(emoji)}
                disabled={saving}
                aria-label={
                  myReaction?.emoji === emoji
                    ? `Quitar reacción ${emoji}`
                    : `Reaccionar como ${role} con ${emoji}`
                }
                aria-pressed={myReaction?.emoji === emoji}
                className={`rounded-full px-1.5 py-1 text-lg transition hover:bg-violet-100 disabled:opacity-50 ${
                  myReaction?.emoji === emoji ? 'bg-violet-100 ring-1 ring-violet-400' : ''
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            disabled={saving}
            aria-label={`Ver todos los emojis para ${role}`}
            aria-expanded={pickerOpen}
            className="shrink-0 rounded-full bg-violet-50 px-2 py-1 text-sm font-semibold text-violet-700 transition hover:bg-violet-100 disabled:opacity-50"
          >
            ▾
          </button>
        </div>

        {pickerOpen ? (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-sm"
            onClick={() => setPickerOpen(false)}
          >
            <div className="w-full max-w-[360px]" onClick={(event) => event.stopPropagation()}>
              <div className="mb-2 flex items-center justify-between rounded-xl bg-white px-3 py-2">
                <span className="text-sm font-semibold text-slate-700">
                  Todos los emojis · {role}
                </span>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label="Cerrar selector de emojis"
                  className="rounded-full px-2 py-1 text-slate-500 hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>
              <EmojiPicker
                onEmojiClick={(emojiData) => void chooseReaction(emojiData.emoji)}
                width="100%"
                height={400}
                lazyLoadEmojis
              />
            </div>
          </div>
        ) : null}

        {reactionError ? (
          <p role="alert" className="text-xs text-rose-600">
            {reactionError}
          </p>
        ) : null}
      </div>
    </article>
  )
}
