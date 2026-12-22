import { createClient } from 'npm:@supabase/supabase-js@2.120.1'
import { createMapStoriesHandler } from '../_shared/mapStories.js'

const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, { auth: { persistSession:false, autoRefreshToken:false } })
Deno.serve(createMapStoriesHandler({ admin, ipSalt:serviceKey }))
