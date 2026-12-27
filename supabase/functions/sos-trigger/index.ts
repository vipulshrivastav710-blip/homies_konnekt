import { corsHeaders, jsonResponse, requireAuthenticatedUser } from '../_shared/auth.ts'

const SOS_DISCLAIMER =
  'HOMIES KONNEKT notified your trusted circle contacts only. Emergency services (112/911) were NOT contacted.'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  try {
    const { userId, username, adminClient } = await requireAuthenticatedUser(req)
    const body = await req.json()
    const {
      circle_id = null,
      idempotency_key,
      note = null,
      include_location = false,
      latitude = null,
      longitude = null,
      accuracy_meters = null,
    } = body ?? {}

    if (typeof idempotency_key !== 'string' || idempotency_key.trim().length < 8) {
      return jsonResponse({ error: 'idempotency_key is required' }, 400)
    }

    // Idempotency check
    const { data: existing } = await adminClient
      .from('sos_events')
      .select('id, status, delivery_status')
      .eq('idempotency_key', idempotency_key)
      .maybeSingle()

    if (existing) {
      return jsonResponse({
        sos_id: existing.id,
        status: existing.status,
        notified_recipients: (existing.delivery_status as { notified_count?: number })?.notified_count ?? 0,
        emergency_services_contacted: false,
        disclaimer: SOS_DISCLAIMER,
      })
    }

    // False-alarm cooldown (60 seconds)
    const { data: recentSos } = await adminClient
      .from('sos_events')
      .select('triggered_at')
      .eq('user_id', userId)
      .order('triggered_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (recentSos && Date.now() - Date.parse(recentSos.triggered_at) < 60_000) {
      return jsonResponse({ error: 'SOS cooldown active. Please wait before re-triggering.' }, 429)
    }

    const hasValidCoords =
      include_location === true &&
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      latitude >= -90 && latitude <= 90 &&
      longitude >= -180 && longitude <= 180

    // Determine trusted circle recipients
    let recipientIds: string[] = []
    if (circle_id) {
      const { data: members } = await adminClient
        .from('circle_members')
        .select('user_id')
        .eq('circle_id', circle_id)
        .neq('user_id', userId)
      recipientIds = (members ?? []).map((m) => m.user_id)
    } else {
      const { data: myCircles } = await adminClient
        .from('circle_members')
        .select('circle_id')
        .eq('user_id', userId)
      const circleIds = (myCircles ?? []).map((c) => c.circle_id)
      if (circleIds.length > 0) {
        const { data: members } = await adminClient
          .from('circle_members')
          .select('user_id')
          .in('circle_id', circleIds)
          .neq('user_id', userId)
        recipientIds = [...new Set((members ?? []).map((m) => m.user_id))]
      }
    }

    const { data: sos, error: insertErr } = await adminClient
      .from('sos_events')
      .insert({
        user_id: userId,
        circle_id,
        idempotency_key,
        status: 'active',
        note: typeof note === 'string' ? note.slice(0, 280) : null,
        coords: hasValidCoords ? `SRID=4326;POINT(${longitude} ${latitude})` : null,
        latitude: hasValidCoords ? latitude : null,
        longitude: hasValidCoords ? longitude : null,
        accuracy_meters: hasValidCoords ? accuracy_meters : null,
        emergency_services_contacted: false,
        delivery_status: { notified_count: recipientIds.length, channel: 'in_app_and_push' },
      })
      .select('id, status')
      .single()

    if (insertErr) return jsonResponse({ error: insertErr.message }, 500)

    if (recipientIds.length > 0) {
      await adminClient.from('notifications').insert(
        recipientIds.map((rid) => ({
          recipient_id: rid,
          actor_id: userId,
          type: 'announcement',
          entity_id: sos.id,
          entity_type: 'sos_event',
          message: `SOS Alert from @${username}${note ? `: ${String(note).slice(0, 120)}` : ''}`,
        })),
      )
    }

    await adminClient.from('audit_logs').insert({
      actor_id: userId,
      action: 'SOS_TRIGGERED',
      target_type: 'SOS_EVENT',
      target_id: sos.id,
      details: { notified_count: recipientIds.length, include_location: hasValidCoords },
    })

    return jsonResponse({
      sos_id: sos.id,
      status: sos.status,
      notified_recipients: recipientIds.length,
      emergency_services_contacted: false,
      disclaimer: SOS_DISCLAIMER,
    })
  } catch (err) {
    if (err instanceof Response) return err
    return jsonResponse({ error: 'Internal error' }, 500)
  }
})
