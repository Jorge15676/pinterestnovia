'use client'
import { Role } from '../lib/types'
import type { RoleNames } from '../lib/types'

export default function RoleGate({
  role,
  roleNames,
  onSelect,
}: {
  role: Role | ''
  roleNames: RoleNames
  onSelect: (role: Role) => void
}) {
  if (role) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[2rem] bg-white p-7 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-rose-100 to-violet-100 text-2xl">
          💌
        </div>
        <h2 className="text-2xl font-semibold text-slate-900">¿Quién eres?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
        Elige tu perfil para que las reacciones y comentarios aparezcan con tu nombre.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelect('Novio')}
            className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-4 text-base font-semibold text-sky-700 transition hover:-translate-y-0.5 hover:bg-sky-100"
          >
            Soy {roleNames.Novio}
          </button>
          <button
            type="button"
            onClick={() => onSelect('Novia')}
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-base font-semibold text-rose-700 transition hover:-translate-y-0.5 hover:bg-rose-100"
          >
            Soy {roleNames.Novia}
          </button>
        </div>
      </div>
    </div>
  )
}
