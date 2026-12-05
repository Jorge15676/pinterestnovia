import { createClient, SupabaseClient } from '@supabase/supabase-js'

const PLACEHOLDER_HOSTS = ['xyzcompany.supabase.co', 'tu-proyecto.supabase.co', 'example.supabase.co']

let cachedClient: SupabaseClient | null = null

function clean(value: string | undefined) {
  return (value || '').trim()
}

export function getSupabaseUrl() {
  return clean(process.env.SUPABASE_URL) || clean(process.env.NEXT_PUBLIC_SUPABASE_URL)
}

export function getSupabaseServerKey() {
  return (
    clean(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    clean(process.env.SUPABASE_ANON_KEY) ||
    clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  )
}

export function hasSupabaseConfig() {
  const url = getSupabaseUrl()
  const key = getSupabaseServerKey()
  if (!url || !key) return false
  try {
    const parsed = new URL(url)
    if (!/^https?:$/.test(parsed.protocol)) return false
    if (PLACEHOLDER_HOSTS.includes(parsed.hostname)) return false
    return true
  } catch {
    return false
  }
}

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient
  if (!hasSupabaseConfig()) {
    throw new Error('Supabase no esta configurado')
  }
  cachedClient = createClient(getSupabaseUrl(), getSupabaseServerKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return cachedClient
}
