import { describe, expect, it } from 'vitest'
import { hasSupabaseConfiguration } from '../src/lib/supabase'

describe('Supabase environment configuration', () => {
  it('does not treat example values as production credentials', () => {
    expect(hasSupabaseConfiguration(
      'https://your-project-ref.supabase.co',
      'your-public-anon-key'
    )).toBe(false)
  })

  it('accepts a non-placeholder HTTPS project URL and public key', () => {
    expect(hasSupabaseConfiguration(
      'https://homies-project.supabase.co',
      'sb_publishable_public-client-key'
    )).toBe(true)
  })

  it('rejects insecure or malformed project URLs', () => {
    expect(hasSupabaseConfiguration('http://homies-project.supabase.co', 'public-key')).toBe(false)
    expect(hasSupabaseConfiguration('not-a-url', 'public-key')).toBe(false)
  })
})
