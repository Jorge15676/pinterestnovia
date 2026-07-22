"use client"
import { useEffect, useState } from 'react'

export default function SpousePrompt({ onSelect }: { onSelect: (role: string) => void }) {
  const [role, setRole] = useState('Marido')
  const [show, setShow] = useState(false)

  useEffect(() => {
    const stored = window.sessionStorage.getItem('spouseRole') || window.localStorage.getItem('spouseRole')
    if (!stored) {
      setShow(true)
    } else {
      onSelect(stored)
    }
  }, [onSelect])

  function chooseRole(value: string) {
    setRole(value)
  }

  function confirmRole() {
    window.sessionStorage.setItem('spouseRole', role)
    setShow(false)
    onSelect(role)
    window.dispatchEvent(new CustomEvent('spouseRoleChanged', { detail: role }))
  }

  if (!show) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
        <h2 className="mb-4 text-xl font-semibold text-slate-900">¿Quién eres?</h2>
        <p className="mb-6 text-sm text-slate-500">Selecciona tu rol para comentar como marido o esposa.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <button type="button" onClick={() => chooseRole('Marido')} className={`rounded-3xl border px-4 py-3 text-base font-semibold transition ${role === 'Marido' ? 'border-violet-600 bg-violet-50 text-violet-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
            Marido
          </button>
          <button type="button" onClick={() => chooseRole('Esposa')} className={`rounded-3xl border px-4 py-3 text-base font-semibold transition ${role === 'Esposa' ? 'border-teal-600 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
            Esposa
          </button>
        </div>
        <button type="button" onClick={confirmRole} className="mt-6 inline-flex items-center justify-center rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-700">
          Continuar como {role}
        </button>
      </div>
    </div>
  )
}
