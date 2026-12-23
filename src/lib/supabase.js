import { createClient } from '@supabase/supabase-js'

// Read the link type before Supabase clears it from the address bar.
export const needsPassword = /type=(invite|recovery)/.test(window.location.hash)

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
