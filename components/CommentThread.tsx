'use client'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { displayRoleName } from '../lib/types'
import type { Comment, Role, RoleNames } from '../lib/types'
import { PROFILE_COLOR_STYLES } from '../lib/profileColors'
import type { RoleColors } from '../lib/profileColors'

const fetcher = async (url: string) => {
  const response = await fetch(url)
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || 'No se pudieron cargar los comentarios')
  return body
}

function formatDate(value: string) {
  try {
    return new Date(value).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })
  } catch {
    return ''
  }
}

function roleStyle(author: string, roleColors: RoleColors) {
  const authorRole = author === 'Novia' ? 'Novia' : 'Novio'
  const color = PROFILE_COLOR_STYLES[roleColors[authorRole]]
  return {
    badge: color.badge,
    avatar: color.avatar,
    bubble: color.bubble,
    quote: color.quote,
  }
}

function byDate(a: Comment, b: Comment) {
  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
}

function QuotedMessage({
  comment,
  role,
  roleNames,
  roleColors,
  onCancel,
}: {
  comment: Comment
  role: Role
  roleNames: RoleNames
  roleColors: RoleColors
  onCancel?: () => void
}) {
  const style = roleStyle(comment.author, roleColors)
  const target = comment.author === role ? 'ti' : displayRoleName(comment.author, roleNames)

  return (
    <div className={`mb-2 flex items-start gap-2 rounded-lg border-l-4 px-3 py-2 ${style.quote}`}>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
          {onCancel ? 'Respondiendo a' : 'En respuesta a'} {target}
        </p>
        <p className="line-clamp-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-500">
          {comment.content}
        </p>
      </div>
      {onCancel ? (
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancelar respuesta"
          className="shrink-0 rounded-full px-1.5 text-sm text-slate-400 transition hover:text-slate-700"
        >
          ×
        </button>
      ) : null}
    </div>
  )
}

function Composer({
  role,
  roleNames,
  roleColors,
  placeholder,
  onSubmit,
  replyingTo,
  onCancel,
}: {
  role: Role
  roleNames: RoleNames
  roleColors: RoleColors
  placeholder: string
  onSubmit: (content: string) => Promise<void>
  replyingTo?: Comment | null
  onCancel?: () => void
}) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    const content = text.trim()
    if (!content || loading) return
    setLoading(true)
    setError('')
    try {
      await onSubmit(content)
      setText('')
      onCancel?.()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No se pudo enviar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className={`rounded-2xl border bg-white p-3 shadow-sm ${
        replyingTo ? 'border-violet-200 ring-2 ring-violet-100' : 'border-slate-200'
      }`}
    >
      {replyingTo ? (
        <QuotedMessage
          comment={replyingTo}
          role={role}
          roleNames={roleNames}
          roleColors={roleColors}
          onCancel={onCancel}
        />
      ) : null}
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            submit()
          }
        }}
        rows={2}
        autoFocus={Boolean(replyingTo)}
        placeholder={placeholder}
        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-violet-400 focus:bg-white"
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${roleStyle(role, roleColors).badge}`}>
          {displayRoleName(role, roleNames)}
        </span>
        <div className="flex items-center gap-2">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-600"
            >
              Cancelar
            </button>
          ) : null}
          <button
            type="button"
            onClick={submit}
            disabled={loading || !text.trim()}
            className="rounded-full bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
          >
            {loading ? 'Enviando...' : 'Enviar'}
          </button>
        </div>
      </div>
      {error ? <p className="mt-2 text-xs text-rose-600">{error}</p> : null}
    </div>
  )
}

function CommentBubble({
  comment,
  quoted,
  onReply,
  replyActive,
  role,
  roleNames,
  roleColors,
}: {
  comment: Comment
  quoted?: Comment | null
  onReply: () => void
  replyActive: boolean
  role: Role
  roleNames: RoleNames
  roleColors: RoleColors
}) {
  const style = roleStyle(comment.author, roleColors)
  const mine = comment.author === role

  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[88%] items-start gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${style.avatar}`}
        >
          {displayRoleName(comment.author, roleNames).slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className={`rounded-2xl p-3 ${
              mine ? style.bubble : 'border border-slate-200 bg-white'
            } ${replyActive ? 'ring-2 ring-violet-200' : ''}`}
          >
            {quoted ? (
              <QuotedMessage comment={quoted} role={role} roleNames={roleNames} roleColors={roleColors} />
            ) : null}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}>
                {displayRoleName(comment.author, roleNames)}
              </span>
              <span className="text-[11px] text-slate-400">{formatDate(comment.created_at)}</span>
            </div>
            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
              {comment.content}
            </p>
            <button
              type="button"
              onClick={onReply}
              className={`mt-1.5 text-[11px] font-semibold transition ${
                replyActive ? 'text-violet-800' : 'text-violet-600 hover:text-violet-800'
              }`}
            >
              {replyActive ? 'Cancelar respuesta' : 'Responder'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CommentThread({
  pinId,
  role,
  roleNames,
  roleColors,
}: {
  pinId: string
  role: Role
  roleNames: RoleNames
  roleColors: RoleColors
}) {
  const { data, error, isLoading, mutate } = useSWR(`/api/comments?pinId=${pinId}`, fetcher, {
    refreshInterval: 4000,
    revalidateOnFocus: true,
  })
  const { mutate: globalMutate } = useSWRConfig()
  const [replyingToId, setReplyingToId] = useState<string | null>(null)
  const comments: Comment[] = useMemo(
    () => (data?.comments || []).slice().sort(byDate),
    [data?.comments],
  )

  useEffect(() => {
    setReplyingToId(null)
  }, [pinId])

  const byId = useMemo(() => new Map(comments.map((comment) => [comment.id, comment])), [comments])
  const replyTarget = replyingToId ? byId.get(replyingToId) || null : null

  const { roots, threads } = useMemo(() => {
    const roots = comments
      .filter((comment) => !comment.parent_id || !byId.has(comment.parent_id))
      .sort(byDate)
    const threads = new Map<string, Comment[]>()

    function rootIdOf(comment: Comment) {
      let current = comment
      const visited = new Set<string>()
      while (current.parent_id && byId.has(current.parent_id) && !visited.has(current.id)) {
        visited.add(current.id)
        current = byId.get(current.parent_id) as Comment
      }
      return current.id
    }

    for (const comment of comments) {
      if (!comment.parent_id || !byId.has(comment.parent_id)) continue
      const rootId = rootIdOf(comment)
      if (rootId === comment.id) continue
      const list = threads.get(rootId) || []
      list.push(comment)
      threads.set(rootId, list)
    }

    for (const list of threads.values()) list.sort(byDate)
    return { roots, threads }
  }, [comments, byId])

  async function addComment(content: string, parentId?: string | null) {
    const response = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinId, content, author: role, parentId: parentId || null }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || 'No se pudo enviar el comentario')
    await Promise.all([mutate(), globalMutate('/api/pins')])
  }

  function toggleReply(comment: Comment) {
    setReplyingToId((current) => (current === comment.id ? null : comment.id))
  }

  function renderComposer(comment: Comment, key: string): ReactNode {
    if (replyingToId !== comment.id) return null
    return (
      <div className="mt-2">
        <Composer
          key={`reply-${key}`}
          role={role}
          roleNames={roleNames}
          roleColors={roleColors}
          placeholder={`Responde a ${displayRoleName(comment.author, roleNames)}...`}
          replyingTo={comment}
          onSubmit={(content) => addComment(content, comment.id)}
          onCancel={() => setReplyingToId(null)}
        />
      </div>
    )
  }

  if (isLoading && comments.length === 0) {
    return <p className="py-6 text-center text-xs text-slate-400">Cargando comentarios...</p>
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-rose-50 p-3 text-xs text-rose-700">
        {error instanceof Error ? error.message : 'No se pudieron cargar los comentarios'}
        <button type="button" onClick={() => mutate()} className="ml-2 font-semibold underline">
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div>
      {roots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-400">
          Todavía no hay comentarios. Escribe el primero.
        </div>
      ) : (
        roots.map((root) => {
          const replies = threads.get(root.id) || []
          return (
            <article key={root.id} className="mt-4">
              <CommentBubble
                comment={root}
                role={role}
                roleNames={roleNames}
                roleColors={roleColors}
                onReply={() => toggleReply(root)}
                replyActive={replyingToId === root.id}
              />
              {renderComposer(root, root.id)}

              {replies.length > 0 ? (
                <div className="mt-2 border-l-2 border-slate-200 pl-3 sm:pl-4">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    {replies.length} {replies.length === 1 ? 'respuesta' : 'respuestas'}
                  </p>
                  {replies.map((reply) => (
                    <div key={reply.id} className="mt-3">
                      <CommentBubble
                        comment={reply}
                        quoted={byId.get(reply.parent_id || '') || null}
                        role={role}
                        roleNames={roleNames}
                        roleColors={roleColors}
                        onReply={() => toggleReply(reply)}
                        replyActive={replyingToId === reply.id}
                      />
                      {renderComposer(reply, reply.id)}
                    </div>
                  ))}
                </div>
              ) : null}
            </article>
          )
        })
      )}

      <div className="mt-5">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
          Comentar el pin
        </p>
        <Composer
          key="main"
          role={role}
          roleNames={roleNames}
          roleColors={roleColors}
          placeholder="Escribe un comentario sobre este pin..."
          onSubmit={(content) => addComment(content, null)}
        />
        {replyTarget ? (
          <p className="mt-1 text-[11px] text-slate-400">
            Tienes una respuesta abierta a{' '}
            {replyTarget.author === role ? 'ti' : displayRoleName(replyTarget.author, roleNames)}.
          </p>
        ) : null}
      </div>
    </div>
  )
}
