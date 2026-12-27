import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const coreMigration = readFileSync(
  resolve(process.cwd(), 'supabase', 'migrations', '20261228000000_homies_konnekt_core.sql'),
  'utf8'
)

describe('HOMIES KONNEKT Core Migration Security Contract', () => {
  it('enables PostGIS and creates all required location, circle, consent, and SOS tables', () => {
    expect(coreMigration).toContain('CREATE EXTENSION IF NOT EXISTS postgis;')
    for (const table of [
      'devices',
      'circles',
      'circle_members',
      'circle_invites',
      'consent_records',
      'locations_latest',
      'location_history',
      'places',
      'geofences',
      'sos_events',
      'check_ins',
      'break_glass_requests'
    ]) {
      expect(coreMigration).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`)
      expect(coreMigration).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`)
    }
  })

  it('prevents direct client writes to locations_latest and location_history', () => {
    expect(coreMigration).toContain('REVOKE INSERT, UPDATE, DELETE ON public.locations_latest FROM anon, authenticated;')
    expect(coreMigration).toContain('REVOKE INSERT, UPDATE, DELETE ON public.location_history FROM anon, authenticated;')
  })

  it('enforces consent-gated location reads and never grants blanket admin access to user locations', () => {
    expect(coreMigration).toContain('target_cm.share_location IS TRUE')
    expect(coreMigration).toContain('target_cm.is_paused IS FALSE')
    const locPolicyMatch = coreMigration.match(/CREATE POLICY "Consent-gated circle location read"[\s\S]*?;/)
    expect(locPolicyMatch).not.toBeNull()
    expect(locPolicyMatch![0]).not.toMatch(/is_staff|is_admin_or_super/)
  })

  it('enforces that SOS events never claim emergency services were contacted', () => {
    expect(coreMigration).toContain('emergency_services_contacted BOOLEAN NOT NULL DEFAULT false CHECK (emergency_services_contacted = false)')
  })
})
