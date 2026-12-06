import emojiRegex from 'emoji-regex'

export type Role = 'Novio' | 'Novia'
export type RoleNames = Record<Role, string>

export const DEFAULT_ROLE_NAMES: RoleNames = {
  Novio: 'Jorge',
  Novia: 'Covita',
}

export function boardTitle(names: RoleNames) {
  return `Board ${names.Novia} y ${names.Novio} 🌻🐸❤️`
}

export function displayRoleName(role: string, names: RoleNames) {
  return isRole(role) ? names[role] : role
}

export const QUICK_REACTION_EMOJIS = ['❤️', '😍', '😂', '🥹', '🔥', '👍'] as const

export type ReactionEmoji = string

export type Pin = {
  id: string
  title?: string | null
  description?: string | null
  duration?: string | null
  image_url?: string | null
  media_url?: string | null
  source_url?: string | null
  board_url?: string | null
  type?: string | null
  added_by?: string | null
  board_position?: number
  is_deleted?: boolean
  created_at?: string
  comment_count?: number
  reactions?: PinReaction[]
}

export type PinReaction = {
  id: string
  pin_id: string
  author: Role
  emoji: ReactionEmoji
  created_at: string
}

export type Comment = {
  id: string
  pin_id: string
  parent_id?: string | null
  content: string
  author: string
  created_at: string
}

export const ROLES: Role[] = ['Novio', 'Novia']

export function isRole(value: unknown): value is Role {
  return value === 'Novio' || value === 'Novia'
}

export function roleFromShareLink(value: string | null): Role | null {
  const normalized = value?.toLowerCase()
  if (normalized === 'jorge') return 'Novio'
  if (normalized === 'covita') return 'Novia'
  return null
}

export function isReactionEmoji(value: unknown): value is ReactionEmoji {
  if (typeof value !== 'string' || value.length > 32) return false
  const matches = value.match(emojiRegex())
  return matches?.length === 1 && matches[0] === value
}
