import { corsHeaders, jsonResponse, requireAuthenticatedUser } from '../_shared/auth.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  try {
    const { userId, username, adminClient } = await requireAuthenticatedUser(req)

    if (username === 'vipul') {
      return jsonResponse(
        { error: 'Founder root account cannot be self-deleted via automated endpoint.' },
        403,
      )
    }

    await adminClient.from('audit_logs').insert({
      actor_id: userId,
      action: 'ACCOUNT_SELF_DELETE_REQUESTED',
      target_type: 'USER',
      target_id: userId,
    })

    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(userId)
    if (deleteErr) return jsonResponse({ error: deleteErr.message }, 500)

    return jsonResponse({ deleted: true, user_id: userId })
  } catch (err) {
    if (err instanceof Response) return err
    return jsonResponse({ error: 'Internal error' }, 500)
  }
})
