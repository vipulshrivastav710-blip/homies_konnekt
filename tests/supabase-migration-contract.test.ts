import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const migration = readFileSync(resolve(
  process.cwd(),
  'supabase',
  'migrations',
  '20261130180000_store_integration_hardening.sql'
), 'utf8')

describe('Supabase integration migration security contract', () => {
  it('revokes direct conversation membership inserts and restricts access to current members', () => {
    expect(migration).toContain('REVOKE INSERT ON public.conversation_members FROM anon, authenticated')
    expect(migration).toContain('target_user_id = auth.uid()')
    expect(migration).toContain('public.is_conversation_member(conversation_id, auth.uid())')
  })

  it('routes group creation through the authenticated membership-checking RPC', () => {
    expect(migration).toContain('CREATE OR REPLACE FUNCTION public.create_group_conversation')
    expect(migration).toContain('All selected accounts must be active members.')
    expect(migration).toContain('GRANT EXECUTE ON FUNCTION public.create_group_conversation(TEXT, UUID[], TEXT) TO authenticated')
  })

  it('does not allow authenticated clients to insert notifications directly', () => {
    expect(migration).toContain('REVOKE INSERT ON public.notifications FROM anon, authenticated')
    expect(migration).toContain('DROP POLICY IF EXISTS "System/users can insert notifications"')
  })

  it('respects private post visibility and only accepts a vote for an open poll option', () => {
    expect(migration).toContain("OR visibility <> 'private'")
    expect(migration).toContain('option.id = poll_votes.option_id')
    expect(migration).toContain('poll.is_closed IS FALSE')
  })
})
