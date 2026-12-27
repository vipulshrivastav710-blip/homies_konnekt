import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

export async function requireAuthenticatedUser(req: Request): Promise<{
  userId: string
  username: string
  adminClient: SupabaseClient
}> {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    throw new Response(JSON.stringify({ error: 'Missing Authorization header' }), { status: 401 })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })

  const { data: userData, error: userErr } = await userClient.auth.getUser()
  if (userErr || !userData.user) {
    throw new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey)
  const { data: profile, error: profErr } = await adminClient
    .from('profiles')
    .select('id, username, is_suspended')
    .eq('id', userData.user.id)
    .maybeSingle()

  if (profErr || !profile || profile.is_suspended) {
    throw new Response(JSON.stringify({ error: 'Active membership required' }), { status: 403 })
  }

  return {
    userId: profile.id,
    username: profile.username,
    adminClient,
  }
}
