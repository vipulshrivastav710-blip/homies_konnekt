export type UserRole = 'super_admin' | 'admin' | 'moderator' | 'member'
export type CircleRole = 'owner' | 'admin' | 'member'
export type PermissionState = 'granted' | 'while_in_use' | 'denied' | 'restricted' | 'unknown'
export type SosStatus = 'active' | 'cancelled' | 'resolved'
export type ConsentType =
  | 'location_foreground'
  | 'location_background'
  | 'location_history'
  | 'battery_telemetry'
  | 'push_notifications'

export interface LocationIngestRequest {
  device_id: string
  latitude: number
  longitude: number
  accuracy_meters: number
  altitude_meters?: number | null
  speed_mps?: number | null
  heading_deg?: number | null
  battery_pct?: number | null
  is_charging?: boolean | null
  is_mock_location?: boolean
  permission_state: PermissionState
  recorded_at: string
  idempotency_key: string
}

export interface LocationIngestResponse {
  accepted: boolean
  sampled_to_history: boolean
  geofence_events_triggered: number
  staleness_rejected?: boolean
  reason?: string
}

export interface SosTriggerRequest {
  circle_id?: string | null
  idempotency_key: string
  note?: string | null
  include_location: boolean
  latitude?: number | null
  longitude?: number | null
  accuracy_meters?: number | null
}

export interface SosTriggerResponse {
  sos_id: string
  status: SosStatus
  notified_recipients: number
  emergency_services_contacted: false
  disclaimer: string
}

export interface SosCancelRequest {
  sos_id: string
  reason?: string | null
}

export interface CheckInRequest {
  circle_id: string
  place_id?: string | null
  message?: string | null
  latitude?: number | null
  longitude?: number | null
  idempotency_key: string
}

export interface ConsentUpdateRequest {
  consent_type: ConsentType
  granted: boolean
  policy_version: string
  circle_id?: string | null
}

export interface ValidationResult<T> {
  ok: boolean
  data?: T
  error?: string
}

export function validateLocationIngest(input: unknown): ValidationResult<LocationIngestRequest> {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Payload must be an object.' }
  }
  const p = input as Record<string, unknown>

  if (typeof p.device_id !== 'string' || p.device_id.trim().length < 8) {
    return { ok: false, error: 'Valid device_id is required.' }
  }
  if (typeof p.latitude !== 'number' || Number.isNaN(p.latitude) || p.latitude < -90 || p.latitude > 90) {
    return { ok: false, error: 'latitude must be between -90 and 90.' }
  }
  if (typeof p.longitude !== 'number' || Number.isNaN(p.longitude) || p.longitude < -180 || p.longitude > 180) {
    return { ok: false, error: 'longitude must be between -180 and 180.' }
  }
  if (typeof p.accuracy_meters !== 'number' || Number.isNaN(p.accuracy_meters) || p.accuracy_meters < 0 || p.accuracy_meters > 5000) {
    return { ok: false, error: 'accuracy_meters must be between 0 and 5000.' }
  }
  if (p.battery_pct !== undefined && p.battery_pct !== null) {
    if (typeof p.battery_pct !== 'number' || p.battery_pct < 0 || p.battery_pct > 100) {
      return { ok: false, error: 'battery_pct must be between 0 and 100.' }
    }
  }
  if (typeof p.recorded_at !== 'string' || Number.isNaN(Date.parse(p.recorded_at))) {
    return { ok: false, error: 'recorded_at must be a valid ISO-8601 timestamp.' }
  }
  if (typeof p.idempotency_key !== 'string' || p.idempotency_key.trim().length < 8) {
    return { ok: false, error: 'idempotency_key is required.' }
  }

  return { ok: true, data: p as unknown as LocationIngestRequest }
}

export function validateSosTrigger(input: unknown): ValidationResult<SosTriggerRequest> {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Payload must be an object.' }
  }
  const p = input as Record<string, unknown>

  if (typeof p.idempotency_key !== 'string' || p.idempotency_key.trim().length < 8) {
    return { ok: false, error: 'idempotency_key is required.' }
  }
  if (typeof p.include_location !== 'boolean') {
    return { ok: false, error: 'include_location boolean is required.' }
  }
  if (p.include_location) {
    if (
      typeof p.latitude !== 'number' ||
      typeof p.longitude !== 'number' ||
      p.latitude < -90 ||
      p.latitude > 90 ||
      p.longitude < -180 ||
      p.longitude > 180
    ) {
      return { ok: false, error: 'Valid latitude and longitude are required when include_location is true.' }
    }
  }

  return { ok: true, data: p as unknown as SosTriggerRequest }
}
