import { createHash } from 'crypto'
import { promises as fs } from 'fs'
import path from 'path'
import rawPins from '../pins.json'
import { upgradePinImage } from './images'
import { cleanPinTexts } from './text'
import { DEFAULT_ROLE_NAMES } from './types'
import type { Comment, Pin, PinReaction, ReactionEmoji, Role, RoleNames } from './types'
import { DEFAULT_ROLE_COLORS, isProfileColor } from './profileColors'
import type { RoleColors } from './profileColors'

type LocalDb = {
  pins: Pin[]
  comments: Comment[]
  reactions: PinReaction[]
  roleNames: RoleNames
  roleColors: RoleColors
}

const DB_DIR = path.join(process.cwd(), 'data')
const DB_FILE = path.join(DB_DIR, 'local-db.json')

let memoryDb: LocalDb | null = null
let writeQueue: Promise<unknown> = Promise.resolve()

function localId(source: string, fallback: string) {
  const hash = createHash('sha1').update(source || fallback).digest('hex').slice(0, 24)
  return `local-${hash}`
}

function seedPins(): Pin[] {
  const now = Date.now()
  const seen = new Set<string>()
  const pins: Pin[] = []

  ;(rawPins as any[]).forEach((raw, index) => {
    const source = raw['Pin URL'] || raw.source_url || ''
    if (source && seen.has(source)) return
    if (source) seen.add(source)
    const image = upgradePinImage(raw['Pin Image'] || raw.image_url || null)
    const duration = raw['Duration'] || null
    const cleaned = cleanPinTexts(raw['Pin Title'], raw['Pin Description'])
    pins.push({
      id: localId(source, `seed-${index}`),
      title: cleaned.title || '',
      description: cleaned.description,
      duration,
      image_url: image,
      media_url: image,
      source_url: source || null,
      board_url: null,
      type: duration ? 'video' : 'image',
      added_by: 'Pinterest',
      is_deleted: false,
      created_at: new Date(now - index * 60_000).toISOString(),
    })
  })

  return pins
}

function emptyDb(): LocalDb {
  return {
    pins: seedPins(),
    comments: [],
    reactions: [],
    roleNames: DEFAULT_ROLE_NAMES,
    roleColors: DEFAULT_ROLE_COLORS,
  }
}

async function readDb(): Promise<LocalDb> {
  if (memoryDb) return memoryDb
  try {
    const text = await fs.readFile(DB_FILE, 'utf8')
    const parsed = JSON.parse(text) as Partial<LocalDb>
    memoryDb = {
      pins: Array.isArray(parsed.pins) && parsed.pins.length > 0 ? parsed.pins : seedPins(),
      comments: Array.isArray(parsed.comments) ? parsed.comments : [],
      reactions: Array.isArray(parsed.reactions) ? parsed.reactions : [],
      roleNames: {
        Novio:
          typeof parsed.roleNames?.Novio === 'string' && parsed.roleNames.Novio.trim()
            ? parsed.roleNames.Novio.trim()
            : DEFAULT_ROLE_NAMES.Novio,
        Novia:
          typeof parsed.roleNames?.Novia === 'string' && parsed.roleNames.Novia.trim()
            ? parsed.roleNames.Novia.trim()
            : DEFAULT_ROLE_NAMES.Novia,
      },
      roleColors: {
        Novio: isProfileColor(parsed.roleColors?.Novio) ? parsed.roleColors.Novio : DEFAULT_ROLE_COLORS.Novio,
        Novia: isProfileColor(parsed.roleColors?.Novia) ? parsed.roleColors.Novia : DEFAULT_ROLE_COLORS.Novia,
      },
    }
  } catch {
    memoryDb = emptyDb()
  }
  return memoryDb
}

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(fn, fn)
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

async function persist(db: LocalDb) {
  memoryDb = db
  try {
    await fs.mkdir(DB_DIR, { recursive: true })
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), 'utf8')
  } catch {
    // Entorno de solo lectura (por ejemplo Vercel): mantenemos el modo memoria.
  }
}

export async function localListPins(type?: string | null): Promise<Pin[]> {
  const db = await readDb()
  const commentsByPin = new Map<string, number>()
  const reactionsByPin = new Map<string, PinReaction[]>()
  for (const comment of db.comments) {
    commentsByPin.set(comment.pin_id, (commentsByPin.get(comment.pin_id) || 0) + 1)
  }
  for (const reaction of db.reactions) {
    const reactions = reactionsByPin.get(reaction.pin_id) || []
    reactions.push(reaction)
    reactionsByPin.set(reaction.pin_id, reactions)
  }
  return db.pins
    .filter((pin) => !pin.is_deleted)
    .filter((pin) => (type ? pin.type === type : true))
    .map((pin) => {
      const imageUrl = upgradePinImage(pin.image_url)
      const mediaUrl = pin.media_url === pin.image_url ? imageUrl : pin.media_url
      return {
        ...pin,
        image_url: imageUrl,
        media_url: mediaUrl,
        ...cleanPinTexts(pin.title, pin.description),
        comment_count: commentsByPin.get(pin.id) || 0,
        reactions: reactionsByPin.get(pin.id) || [],
      }
    })
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
}

export async function localAddPin(pin: Omit<Pin, 'id'> & { id?: string }): Promise<Pin> {
  return withLock(async () => {
    const db = await readDb()
    const existing = db.pins.find(
      (item) => (pin.source_url && item.source_url === pin.source_url) || (pin.id && item.id === pin.id),
    )
    const saved: Pin = {
      ...existing,
      ...pin,
      id: existing?.id || pin.id || localId(pin.source_url || '', `${Date.now()}`),
      is_deleted: false,
      created_at: existing?.created_at || pin.created_at || new Date().toISOString(),
    }
    const cleaned = cleanPinTexts(saved.title, saved.description)
    saved.title = cleaned.title
    saved.description = cleaned.description
    const pins = existing
      ? db.pins.map((item) => (item.id === existing.id ? saved : item))
      : [saved, ...db.pins]
    await persist({ ...db, pins })
    return saved
  })
}

export async function localDeletePin(id: string): Promise<boolean> {
  return withLock(async () => {
    const db = await readDb()
    let found = false
    const pins = db.pins.map((pin) => {
      if (pin.id !== id) return pin
      found = true
      return { ...pin, is_deleted: true }
    })
    if (found) await persist({ ...db, pins })
    return found
  })
}

export async function localListComments(pinId: string): Promise<Comment[]> {
  const db = await readDb()
  return db.comments
    .filter((comment) => comment.pin_id === pinId)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
}

export async function localAddComment(comment: Omit<Comment, 'id' | 'created_at'>): Promise<Comment> {
  return withLock(async () => {
    const db = await readDb()
    const saved: Comment = {
      ...comment,
      id: `local-comment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      created_at: new Date().toISOString(),
    }
    await persist({ ...db, comments: [...db.comments, saved] })
    return saved
  })
}

export async function localSavePinReaction(input: {
  pinId: string
  author: Role
  emoji: ReactionEmoji
}): Promise<PinReaction> {
  return withLock(async () => {
    const db = await readDb()
    if (!db.pins.some((pin) => pin.id === input.pinId && !pin.is_deleted)) {
      throw new Error('No se encontró el pin para guardar la reacción.')
    }

    const existing = db.reactions.find(
      (reaction) => reaction.pin_id === input.pinId && reaction.author === input.author,
    )
    const saved: PinReaction = {
      id: existing?.id || `local-reaction-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      pin_id: input.pinId,
      author: input.author,
      emoji: input.emoji,
      created_at: existing?.created_at || new Date().toISOString(),
    }
    const reactions = existing
      ? db.reactions.map((reaction) => (reaction.id === existing.id ? saved : reaction))
      : [...db.reactions, saved]
    await persist({ ...db, reactions })
    return saved
  })
}

export async function localRemovePinReaction(pinId: string, author: Role): Promise<void> {
  return withLock(async () => {
    const db = await readDb()
    const reactions = db.reactions.filter(
      (reaction) => !(reaction.pin_id === pinId && reaction.author === author),
    )
    if (reactions.length !== db.reactions.length) await persist({ ...db, reactions })
  })
}

export async function localGetRoleNames(): Promise<RoleNames> {
  const db = await readDb()
  return { ...db.roleNames }
}

export async function localSaveRoleNames(roleNames: RoleNames): Promise<RoleNames> {
  return withLock(async () => {
    const db = await readDb()
    const saved = {
      Novio: roleNames.Novio.trim(),
      Novia: roleNames.Novia.trim(),
    }
    await persist({ ...db, roleNames: saved })
    return saved
  })
}

export async function localGetRoleColors(): Promise<RoleColors> {
  const db = await readDb()
  return { ...db.roleColors }
}

export async function localSaveRoleColors(roleColors: RoleColors): Promise<RoleColors> {
  return withLock(async () => {
    const db = await readDb()
    const saved = { ...roleColors }
    await persist({ ...db, roleColors: saved })
    return saved
  })
}

export async function localPinExists(pinId: string): Promise<boolean> {
  const db = await readDb()
  return db.pins.some((pin) => pin.id === pinId)
}

export async function localCounts() {
  const db = await readDb()
  const pins = db.pins.filter((pin) => !pin.is_deleted)
  return {
    pins: pins.length,
    comments: db.comments.length,
    lastPinAt: pins.reduce<string | null>((latest, pin) => {
      if (!pin.created_at) return latest
      if (!latest) return pin.created_at
      return new Date(pin.created_at) > new Date(latest) ? pin.created_at : latest
    }, null),
  }
}
