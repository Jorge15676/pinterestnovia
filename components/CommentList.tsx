"use client"
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function CommentList({ pinId }: { pinId: string }) {
  const { data } = useSWR(`/api/comments?pinId=${pinId}`, fetcher, { refreshInterval: 5000 })
  const comments = data?.comments || []

  return (
    <div className="mt-2 space-y-3">
      {comments.map((c: any) => {
        const role = c.author_team || c.author || 'Marido'
        const displayAuthor = c.author || role
        const badgeClass = role === 'Esposa' ? 'bg-pink-100 text-pink-700' : 'bg-sky-100 text-sky-700'

        return (
          <div key={c.id} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between gap-3 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-700">{displayAuthor}</span>
                <span className="text-slate-400">·</span>
                <span className="text-xs text-slate-500">Escribió</span>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${badgeClass}`}>{role}</span>
              </div>
              <span>{new Date(c.created_at).toLocaleString()}</span>
            </div>
            <div className="text-sm leading-7 text-slate-700">{c.content}</div>
          </div>
        )
      })}
    </div>
  )
}
