import { createClient } from 'npm:@supabase/supabase-js@2.120.1'
import { createShareStoryHandler } from '../_shared/shareStory.js'

const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

// This intentionally accepts visitors without accounts; only this server can write.
Deno.serve(createShareStoryHandler({ admin, ipSalt: serviceKey }))
