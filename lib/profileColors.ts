import type { Role } from './types'

export const PROFILE_COLOR_OPTIONS = [
  { value: 'sky', label: 'Azul', swatch: 'bg-sky-500' },
  { value: 'rose', label: 'Rosa', swatch: 'bg-rose-500' },
  { value: 'violet', label: 'Violeta', swatch: 'bg-violet-500' },
  { value: 'emerald', label: 'Verde', swatch: 'bg-emerald-500' },
  { value: 'amber', label: 'Ámbar', swatch: 'bg-amber-500' },
  { value: 'cyan', label: 'Cian', swatch: 'bg-cyan-500' },
  { value: 'fuchsia', label: 'Fucsia', swatch: 'bg-fuchsia-500' },
  { value: 'orange', label: 'Naranja', swatch: 'bg-orange-500' },
] as const

export type ProfileColor = (typeof PROFILE_COLOR_OPTIONS)[number]['value']

export type RoleColors = {
  Novio: ProfileColor
  Novia: ProfileColor
}

export const DEFAULT_ROLE_COLORS: RoleColors = {
  Novio: 'sky',
  Novia: 'rose',
}

export const PROFILE_COLOR_STYLES: Record<
  ProfileColor,
  {
    activeButton: string
    inactiveButton: string
    inputLabel: string
    inputBorder: string
    badge: string
    avatar: string
    bubble: string
    quote: string
    addedByBadge: string
    reaction: string
    reactionAuthor: string
    selectedReaction: string
    gateButton: string
  }
> = {
  sky: {
    activeButton: 'bg-sky-600 text-white',
    inactiveButton: 'text-slate-500 hover:bg-sky-50',
    inputLabel: 'text-sky-700',
    inputBorder: 'border-sky-100 focus:border-sky-400',
    badge: 'bg-sky-100 text-sky-700',
    avatar: 'bg-sky-600',
    bubble: 'border border-sky-100 bg-sky-50',
    quote: 'border-sky-300 bg-sky-50/80',
    addedByBadge: 'bg-sky-50/95 text-sky-800',
    reaction: 'bg-sky-100 text-sky-800',
    reactionAuthor: 'bg-sky-600',
    selectedReaction: 'bg-sky-100 ring-1 ring-sky-400',
    gateButton: 'border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100',
  },
  rose: {
    activeButton: 'bg-rose-600 text-white',
    inactiveButton: 'text-slate-500 hover:bg-rose-50',
    inputLabel: 'text-rose-700',
    inputBorder: 'border-rose-100 focus:border-rose-400',
    badge: 'bg-rose-100 text-rose-700',
    avatar: 'bg-rose-600',
    bubble: 'border border-rose-100 bg-rose-50',
    quote: 'border-rose-300 bg-rose-50/80',
    addedByBadge: 'bg-rose-50/95 text-rose-800',
    reaction: 'bg-rose-100 text-rose-800',
    reactionAuthor: 'bg-rose-600',
    selectedReaction: 'bg-rose-100 ring-1 ring-rose-400',
    gateButton: 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',
  },
  violet: {
    activeButton: 'bg-violet-600 text-white',
    inactiveButton: 'text-slate-500 hover:bg-violet-50',
    inputLabel: 'text-violet-700',
    inputBorder: 'border-violet-100 focus:border-violet-400',
    badge: 'bg-violet-100 text-violet-700',
    avatar: 'bg-violet-600',
    bubble: 'border border-violet-100 bg-violet-50',
    quote: 'border-violet-300 bg-violet-50/80',
    addedByBadge: 'bg-violet-50/95 text-violet-800',
    reaction: 'bg-violet-100 text-violet-800',
    reactionAuthor: 'bg-violet-600',
    selectedReaction: 'bg-violet-100 ring-1 ring-violet-400',
    gateButton: 'border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100',
  },
  emerald: {
    activeButton: 'bg-emerald-600 text-white',
    inactiveButton: 'text-slate-500 hover:bg-emerald-50',
    inputLabel: 'text-emerald-700',
    inputBorder: 'border-emerald-100 focus:border-emerald-400',
    badge: 'bg-emerald-100 text-emerald-700',
    avatar: 'bg-emerald-600',
    bubble: 'border border-emerald-100 bg-emerald-50',
    quote: 'border-emerald-300 bg-emerald-50/80',
    addedByBadge: 'bg-emerald-50/95 text-emerald-800',
    reaction: 'bg-emerald-100 text-emerald-800',
    reactionAuthor: 'bg-emerald-600',
    selectedReaction: 'bg-emerald-100 ring-1 ring-emerald-400',
    gateButton: 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  },
  amber: {
    activeButton: 'bg-amber-600 text-white',
    inactiveButton: 'text-slate-500 hover:bg-amber-50',
    inputLabel: 'text-amber-800',
    inputBorder: 'border-amber-100 focus:border-amber-500',
    badge: 'bg-amber-100 text-amber-800',
    avatar: 'bg-amber-600',
    bubble: 'border border-amber-100 bg-amber-50',
    quote: 'border-amber-300 bg-amber-50/80',
    addedByBadge: 'bg-amber-50/95 text-amber-900',
    reaction: 'bg-amber-100 text-amber-900',
    reactionAuthor: 'bg-amber-600',
    selectedReaction: 'bg-amber-100 ring-1 ring-amber-500',
    gateButton: 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
  },
  cyan: {
    activeButton: 'bg-cyan-600 text-white',
    inactiveButton: 'text-slate-500 hover:bg-cyan-50',
    inputLabel: 'text-cyan-700',
    inputBorder: 'border-cyan-100 focus:border-cyan-400',
    badge: 'bg-cyan-100 text-cyan-700',
    avatar: 'bg-cyan-600',
    bubble: 'border border-cyan-100 bg-cyan-50',
    quote: 'border-cyan-300 bg-cyan-50/80',
    addedByBadge: 'bg-cyan-50/95 text-cyan-800',
    reaction: 'bg-cyan-100 text-cyan-800',
    reactionAuthor: 'bg-cyan-600',
    selectedReaction: 'bg-cyan-100 ring-1 ring-cyan-400',
    gateButton: 'border border-cyan-200 bg-cyan-50 text-cyan-700 hover:bg-cyan-100',
  },
  fuchsia: {
    activeButton: 'bg-fuchsia-600 text-white',
    inactiveButton: 'text-slate-500 hover:bg-fuchsia-50',
    inputLabel: 'text-fuchsia-700',
    inputBorder: 'border-fuchsia-100 focus:border-fuchsia-400',
    badge: 'bg-fuchsia-100 text-fuchsia-700',
    avatar: 'bg-fuchsia-600',
    bubble: 'border border-fuchsia-100 bg-fuchsia-50',
    quote: 'border-fuchsia-300 bg-fuchsia-50/80',
    addedByBadge: 'bg-fuchsia-50/95 text-fuchsia-800',
    reaction: 'bg-fuchsia-100 text-fuchsia-800',
    reactionAuthor: 'bg-fuchsia-600',
    selectedReaction: 'bg-fuchsia-100 ring-1 ring-fuchsia-400',
    gateButton: 'border border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700 hover:bg-fuchsia-100',
  },
  orange: {
    activeButton: 'bg-orange-600 text-white',
    inactiveButton: 'text-slate-500 hover:bg-orange-50',
    inputLabel: 'text-orange-700',
    inputBorder: 'border-orange-100 focus:border-orange-400',
    badge: 'bg-orange-100 text-orange-700',
    avatar: 'bg-orange-600',
    bubble: 'border border-orange-100 bg-orange-50',
    quote: 'border-orange-300 bg-orange-50/80',
    addedByBadge: 'bg-orange-50/95 text-orange-800',
    reaction: 'bg-orange-100 text-orange-800',
    reactionAuthor: 'bg-orange-600',
    selectedReaction: 'bg-orange-100 ring-1 ring-orange-400',
    gateButton: 'border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100',
  },
}

export function isProfileColor(value: unknown): value is ProfileColor {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PROFILE_COLOR_STYLES, value)
}

export function isRoleColors(value: unknown): value is RoleColors {
  if (typeof value !== 'object' || value === null) return false
  const colors = value as Record<string, unknown>
  return isProfileColor(colors.Novio) && isProfileColor(colors.Novia)
}
