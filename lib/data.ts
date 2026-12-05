import { getSupabaseAdmin, hasSupabaseConfig } from './supabaseAdmin'
import {
  localAddComment,
  localAddPin,
  localCounts,
  localDeletePin,
  localListComments,
  localListPins,
  localPinExists,
  localRemovePinReaction,
  localSavePinReaction,
} from './localStore'
import type { Comment, Pin, PinReaction, ReactionEmoji, Role } from './types'
import { cleanPinTexts } from './text'

type Backend = 'supabase' | 'local'

const DOWN_FOR_MS = 5 * 60 * 1000
let supabaseDownUntil = 0
let lastSupabaseError = ''

function mode() {
  const value = (process.env.DATA_BACKEND || 'auto').toLowerCase()
  if (value === 'local') return 'local'
  if (value === 'supabase') return 'supabase'
  return 'auto'
}

function supabaseAvailable() {
  if (!hasSupabaseConfig()) return false
  if (mode() === 'local') return false
  if (mode() === 'supabase') return true
  return Date.now() > supabaseDownUntil
}

function markSupabaseDown(error: unknown) {
  lastSupabaseError = error instanceof Error ? error.message : String(error)
  supabaseDownUntil = Date.now() + DOWN_FOR_MS
  console.warn('[data] Supabase no disponible, uso almacen local:', lastSupabaseError)
}

function canFallback() {
  return mode() !== 'supabase'
}

function mapPin(row: any): Pin {
  const cleaned = cleanPinTexts(row?.title, row?.description)
  const { raw_data, comments, pin_reactions, ...pin } = row || {}
  return {
    ...pin,
    ...cleaned,
    comment_count: Array.isArray(comments) ? Number(comments[0]?.count || 0) : row?.comment_count || 0,
  }
}

export async function listPins(type?: string | null): Promise<Pin[]> {
  if (supabaseAvailable()) {
    try {
      let query = getSupabaseAdmin()
        .from('pins')
        .select('*, comments(count), pin_reactions(*)')
        .eq('is_deleted', false)
      if (type) query = query.eq('type', type)
      const { data, error } = await query.order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return (data || []).map((row) => ({
        ...mapPin(row),
        reactions: Array.isArray(row.pin_reactions) ? (row.pin_reactions as PinReaction[]) : [],
      }))
    } catch (error) {
      markSupabaseDown(error)
      if (!canFallback()) throw error
    }
  }
  return localListPins(type)
}

export async function addPin(pin: Partial<Pin>): Promise<Pin> {
  if (supabaseAvailable()) {
    try {
      const cleaned = cleanPinTexts(pin.title, pin.description)
      const payload = {
        title: cleaned.title,
        description: cleaned.description,
        duration: pin.duration || null,
        image_url: pin.image_url || null,
        media_url: pin.media_url || pin.image_url || null,
        source_url: pin.source_url || null,
        board_url: pin.board_url || null,
        type: pin.type || 'image',
        added_by: pin.added_by || null,
      }
      const sb = getSupabaseAdmin()
      const request = payload.source_url
        ? sb.from('pins').upsert([payload], { onConflict: 'source_url' }).select().single()
        : sb.from('pins').insert([payload]).select().single()
      const { data, error } = await request
      if (error) throw new Error(error.message)
      return mapPin(data)
    } catch (error) {
      markSupabaseDown(error)
      if (!canFallback()) throw error
    }
  }
  return localAddPin(pin as Omit<Pin, 'id'>)
}

export async function deletePin(id: string): Promise<void> {
  if (supabaseAvailable()) {
    try {
      const { error } = await getSupabaseAdmin()
        .from('pins')
        .update({ is_deleted: true, deleted_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw new Error(error.message)
      return
    } catch (error) {
      markSupabaseDown(error)
      if (!canFallback()) throw error
    }
  }
  await localDeletePin(id)
}

export async function listComments(pinId: string): Promise<Comment[]> {
  if (supabaseAvailable()) {
    try {
      const { data, error } = await getSupabaseAdmin()
        .from('comments')
        .select('*')
        .eq('pin_id', pinId)
        .order('created_at', { ascending: true })
      if (error) throw new Error(error.message)
      return data || []
    } catch (error) {
      markSupabaseDown(error)
      if (!canFallback()) throw error
    }
  }
  return localListComments(pinId)
}

export async function addComment(input: {
  pinId: string
  parentId?: string | null
  content: string
  author: string
}): Promise<Comment> {
  if (supabaseAvailable()) {
    try {
      const payload: any = {
        pin_id: input.pinId,
        content: input.content,
        author: input.author,
      }
      if (input.parentId) payload.parent_id = input.parentId
      const { data, error } = await getSupabaseAdmin().from('comments').insert([payload]).select().single()
      if (error) throw new Error(error.message)
      return data
    } catch (error) {
      markSupabaseDown(error)
      if (!canFallback()) throw error
    }
  }
  return localAddComment({
    pin_id: input.pinId,
    parent_id: input.parentId || null,
    content: input.content,
    author: input.author,
  })
}

export async function savePinReaction(input: {
  pinId: string
  author: Role
  emoji: ReactionEmoji
}): Promise<PinReaction> {
  if (supabaseAvailable()) {
    try {
      const { data, error } = await getSupabaseAdmin()
        .from('pin_reactions')
        .upsert(
          { pin_id: input.pinId, author: input.author, emoji: input.emoji },
          { onConflict: 'pin_id,author' },
        )
        .select('*')
        .single()
      if (error) throw new Error(error.message)
      return data as PinReaction
    } catch (error) {
      markSupabaseDown(error)
      if (!canFallback()) throw error
    }
  }
  return localSavePinReaction(input)
}

export async function removePinReaction(pinId: string, author: Role): Promise<void> {
  if (supabaseAvailable()) {
    try {
      const { error } = await getSupabaseAdmin()
        .from('pin_reactions')
        .delete()
        .eq('pin_id', pinId)
        .eq('author', author)
      if (error) throw new Error(error.message)
      return
    } catch (error) {
      markSupabaseDown(error)
      if (!canFallback()) throw error
    }
  }
  await localRemovePinReaction(pinId, author)
}

export async function pinExists(pinId: string): Promise<boolean> {
  if (supabaseAvailable()) {
    try {
      const { data, error } = await getSupabaseAdmin().from('pins').select('id').eq('id', pinId).maybeSingle()
      if (error) throw new Error(error.message)
      return Boolean(data)
    } catch (error) {
      markSupabaseDown(error)
      if (!canFallback()) throw error
    }
  }
  return localPinExists(pinId)
}

export async function getStatus() {
  const backend: Backend = supabaseAvailable() ? 'supabase' : 'local'
  let counts = { pins: 0, comments: 0, lastPinAt: null as string | null }

  if (backend === 'supabase') {
    try {
      const sb = getSupabaseAdmin()
      const [pinsResult, latestResult] = await Promise.all([
        sb.from('pins').select('*', { count: 'exact', head: true }).eq('is_deleted', false),
        sb
          .from('pins')
          .select('created_at')
          .eq('is_deleted', false)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])
      if (pinsResult.error) throw new Error(pinsResult.error.message)
      if (latestResult.error) throw new Error(latestResult.error.message)
      const commentsResult = await sb.from('comments').select('*', { count: 'exact', head: true })
      counts = {
        pins: pinsResult.count || 0,
        comments: commentsResult.count || 0,
        lastPinAt: (latestResult.data as any)?.created_at || null,
      }
    } catch (error) {
      markSupabaseDown(error)
      counts = await localCounts()
      return {
        backend: 'local' as Backend,
        supabaseConfigured: hasSupabaseConfig(),
        supabaseError: lastSupabaseError,
        telegramConfigured: hasTelegram(),
        syncConfigured: hasGithubSync(),
        counts,
      }
    }
  } else {
    counts = await localCounts()
  }

  return {
    backend,
    supabaseConfigured: hasSupabaseConfig(),
    supabaseError: lastSupabaseError,
    telegramConfigured: hasTelegram(),
    syncConfigured: hasGithubSync(),
    counts,
  }
}

export function hasTelegram() {
  return Boolean((process.env.TELEGRAM_BOT_TOKEN || '').trim() && (process.env.TELEGRAM_CHAT_ID || '').trim())
}

export function hasGithubSync() {
  return Boolean((process.env.GITHUB_DISPATCH_TOKEN || '').trim() && (process.env.GITHUB_REPO || '').trim())
}
