import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null as any

export const supabaseServer = (serviceKey?: string) => {
  const key = serviceKey || process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey

  if (!supabaseUrl || !key) {
    throw new Error('supabaseKey is required.')
  }

  return createClient(supabaseUrl, key)
}
