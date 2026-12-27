import { corsHeaders, jsonResponse, requireAuthenticatedUser } from '../_shared/auth.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  try {
    const { userId, adminClient } = await requireAuthenticatedUser(req)
    const { sos_id, reason = null } = await req.json()

    if (typeof sos_id !== 'string') {
      return jsonResponse({ error: 'sos_id is required' }, 400)
    }

    const { data, error } = await adminClient
      .from('sos_events')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        note: typeof reason === 'string' ? reason.slice(0, 280) : null,
      })
      .eq('id', sos_id)
      .eq('user_id', userId)
      .eq('status', 'active')
      .select('id, status, cancelled_at')
      .maybeSingle()

    if (error) return jsonResponse({ error: error.message }, 500)
    if (!data) return jsonResponse({ error: 'Active SOS event not found' }, 404)

    await adminClient.from('audit_logs').insert({
      actor_id: userId,
      action: 'SOS_CANCELLED',
      target_type: 'SOS_EVENT',
      target_id: sos_id,
    })

    return jsonResponse({ sos_id: data.id, status: data.status, cancelled_at: data.cancelled_at })
  } catch (err) {
    if (err instanceof Response) return err
    return jsonResponse({ error: 'Internal error' }, 500)
  }
})
