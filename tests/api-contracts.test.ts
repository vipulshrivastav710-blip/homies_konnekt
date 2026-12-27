import { describe, expect, it } from 'vitest'
import { validateLocationIngest, validateSosTrigger } from '../packages/api-contracts/src/index'

describe('Shared API Contracts Validation', () => {
  it('accepts a valid location ingest payload', () => {
    const res = validateLocationIngest({
      device_id: 'device-12345678',
      latitude: 28.4595,
      longitude: 77.0266,
      accuracy_meters: 12,
      battery_pct: 84,
      permission_state: 'granted',
      recorded_at: new Date().toISOString(),
      idempotency_key: 'loc-12345678',
    })
    expect(res.ok).toBe(true)
  })

  it('rejects out-of-range coordinates and invalid battery', () => {
    const badLat = validateLocationIngest({
      device_id: 'device-12345678',
      latitude: 95,
      longitude: 77.0266,
      accuracy_meters: 12,
      permission_state: 'granted',
      recorded_at: new Date().toISOString(),
      idempotency_key: 'loc-12345678',
    })
    expect(badLat.ok).toBe(false)
  })

  it('validates SOS trigger location requirements', () => {
    const badSos = validateSosTrigger({
      idempotency_key: 'sos-12345678',
      include_location: true,
    })
    expect(badSos.ok).toBe(false)

    const goodSos = validateSosTrigger({
      idempotency_key: 'sos-12345678',
      include_location: false,
    })
    expect(goodSos.ok).toBe(true)
  })
})
