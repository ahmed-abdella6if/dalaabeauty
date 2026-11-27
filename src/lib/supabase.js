import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && key && !url.includes('YOUR-PROJECT'))

// Only the public anon/publishable key is ever used in the browser.
// All authorization is enforced by Row Level Security in the database.
export const supabase = isSupabaseConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null

export const PRODUCT_BUCKET = 'product-images'
