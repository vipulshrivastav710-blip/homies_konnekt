import { corsHeaders, jsonResponse, requireAuthenticatedUser } from '../_shared/auth.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  try {
    const { userId, adminClient } = await requireAuthenticatedUser(req)

    const [profile, circles, consents, history, checkIns, sosEvents] = await Promise.all([
      adminClient.from('profiles').select('id, username, full_name, created_at').eq('id', userId).maybeSingle(),
      adminClient.from('circle_members').select('circle_id, role, share_location, is_paused, joined_at').eq('user_id', userId),
      adminClient.from('consent_records').select('consent_type, granted, policy_version, recorded_at').eq('user_id', userId),
      adminClient.from('location_history').select('latitude, longitude, accuracy_meters, recorded_at').eq('user_id', userId).order('recorded_at', { ascending: false }).limit(500),
      adminClient.from('check_ins').select('circle_id, message, created_at').eq('user_id', userId),
      adminClient.from('sos_events').select('id, status, triggered_at, cancelled_at').eq('user_id', userId),
    ])

    await adminClient.from('audit_logs').insert({
      actor_id: userId,
      action: 'ACCOUNT_DATA_EXPORTED',
      target_type: 'USER',
      target_id: userId,
    })

    return jsonResponse({
      exported_at: new Date().toISOString(),
      profile: profile.data,
      circles: circles.data ?? [],
      consents: consents.data ?? [],
      location_history: history.data ?? [],
      check_ins: checkIns.data ?? [],
      sos_events: sosEvents.data ?? [],
    })
  } catch (err) {
    if (err instanceof Response) return err
    return jsonResponse({ error: 'Internal error' }, 500)
  }
})
