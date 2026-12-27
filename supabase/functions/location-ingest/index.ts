import { corsHeaders, jsonResponse, requireAuthenticatedUser } from '../_shared/auth.ts'
import { haversineMeters, isImpossibleJump, shouldSampleHistory } from '../_shared/geo.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  try {
    const { userId, adminClient } = await requireAuthenticatedUser(req)
    const body = await req.json()

    const {
      device_id,
      latitude,
      longitude,
      accuracy_meters,
      speed_mps = null,
      heading_deg = null,
      battery_pct = null,
      is_mock_location = false,
      permission_state,
      recorded_at,
    } = body ?? {}

    if (
      typeof device_id !== 'string' ||
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      typeof accuracy_meters !== 'number' ||
      latitude < -90 || latitude > 90 ||
      longitude < -180 || longitude > 180 ||
      accuracy_meters < 0 || accuracy_meters > 5000 ||
      typeof recorded_at !== 'string' ||
      Number.isNaN(Date.parse(recorded_at))
    ) {
      return jsonResponse({ error: 'Invalid location payload' }, 400)
    }

    const recordedMs = Date.parse(recorded_at)
    const nowMs = Date.now()
    if (nowMs - recordedMs > 15 * 60 * 1000 || recordedMs - nowMs > 2 * 60 * 1000) {
      return jsonResponse({ accepted: false, staleness_rejected: true, reason: 'Stale or future timestamp' }, 400)
    }

    // Verify user has at least one active, non-paused circle sharing enabled
    const { data: sharingCircles } = await adminClient
      .from('circle_members')
      .select('id, share_battery')
      .eq('user_id', userId)
      .eq('share_location', true)
      .eq('is_paused', false)

    if (!sharingCircles || sharingCircles.length === 0) {
      return jsonResponse({ accepted: false, reason: 'Location sharing is paused or disabled' }, 403)
    }

    // Rate limit & spoofing check against previous latest location
    const { data: prev } = await adminClient
      .from('locations_latest')
      .select('latitude, longitude, recorded_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle()

    if (prev) {
      const sinceLastUpdateSec = (nowMs - Date.parse(prev.updated_at)) / 1000
      if (sinceLastUpdateSec < 5) {
        return jsonResponse({ error: 'Rate limit exceeded' }, 429)
      }
      const elapsedSec = (recordedMs - Date.parse(prev.recorded_at)) / 1000
      const dist = haversineMeters(prev.latitude, prev.longitude, latitude, longitude)
      if (is_mock_location || isImpossibleJump(dist, elapsedSec)) {
        return jsonResponse({ accepted: false, reason: 'Location integrity check failed' }, 422)
      }
    }

    const allowBattery = sharingCircles.some((c) => c.share_battery)
    const pointWkt = `SRID=4326;POINT(${longitude} ${latitude})`

    const { error: upsertErr } = await adminClient.from('locations_latest').upsert({
      user_id: userId,
      device_id,
      coords: pointWkt,
      latitude,
      longitude,
      accuracy_meters,
      speed_mps,
      heading_deg,
      battery_pct: allowBattery ? battery_pct : null,
      is_paused: false,
      is_mock_suspected: Boolean(is_mock_location),
      recorded_at,
      updated_at: new Date().toISOString(),
    })

    if (upsertErr) return jsonResponse({ error: upsertErr.message }, 500)

    await adminClient
      .from('devices')
      .update({
        permission_state: permission_state ?? 'unknown',
        battery_pct: allowBattery ? battery_pct : null,
        last_heartbeat_at: new Date().toISOString(),
      })
      .eq('id', device_id)
      .eq('user_id', userId)

    // Conditional location history sampling
    let sampled = false
    const { data: historyConsent } = await adminClient
      .from('consent_records')
      .select('granted')
      .eq('user_id', userId)
      .eq('consent_type', 'location_history')
      .order('recorded_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (historyConsent?.granted) {
      const { data: lastHist } = await adminClient
        .from('location_history')
        .select('latitude, longitude, recorded_at')
        .eq('user_id', userId)
        .order('recorded_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (shouldSampleHistory(lastHist, latitude, longitude, recorded_at)) {
        await adminClient.from('location_history').insert({
          user_id: userId,
          device_id,
          coords: pointWkt,
          latitude,
          longitude,
          accuracy_meters,
          recorded_at,
        })
        sampled = true
      }
    }

    // Geofence evaluation with duplicate suppression
    let geofenceTriggered = 0
    const { data: fences } = await adminClient
      .from('geofences')
      .select('id, place_id, notify_on_enter, notify_on_exit, last_state, last_triggered_at, cooldown_seconds, places(id, name, circle_id, latitude, longitude, radius_meters)')
      .eq('user_id', userId)

    for (const fence of fences ?? []) {
      const place = (fence as unknown as { places: { id: string; name: string; circle_id: string; latitude: number; longitude: number; radius_meters: number } | null }).places
      if (!place) continue
      const dist = haversineMeters(latitude, longitude, place.latitude, place.longitude)
      const nextState = dist <= place.radius_meters ? 'inside' : 'outside'
      if (nextState !== fence.last_state && fence.last_state !== 'unknown') {
        const lastTrigMs = fence.last_triggered_at ? Date.parse(fence.last_triggered_at) : 0
        const cooldownOk = (nowMs - lastTrigMs) / 1000 >= fence.cooldown_seconds
        const shouldNotify =
          cooldownOk &&
          ((nextState === 'inside' && fence.notify_on_enter) ||
            (nextState === 'outside' && fence.notify_on_exit))

        await adminClient
          .from('geofences')
          .update({
            last_state: nextState,
            ...(shouldNotify ? { last_triggered_at: new Date().toISOString() } : {}),
          })
          .eq('id', fence.id)

        if (shouldNotify) geofenceTriggered += 1
      } else if (fence.last_state === 'unknown') {
        await adminClient.from('geofences').update({ last_state: nextState }).eq('id', fence.id)
      }
    }

    return jsonResponse({
      accepted: true,
      sampled_to_history: sampled,
      geofence_events_triggered: geofenceTriggered,
    })
  } catch (err) {
    if (err instanceof Response) return err
    return jsonResponse({ error: 'Internal error' }, 500)
  }
})
