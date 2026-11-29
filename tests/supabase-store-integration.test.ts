import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { rpcMock } = vi.hoisted(() => ({
  rpcMock: vi.fn()
}))

vi.mock('../src/lib/supabase', () => ({
  supabase: { rpc: rpcMock },
  isSupabaseConfigured: true
}))

import { useAuthStore } from '../src/stores/auth'
import { useChatStore } from '../src/stores/chat'
import { useFunStore } from '../src/stores/fun'

describe('Supabase-backed store operations', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    rpcMock.mockReset()
    const auth = useAuthStore()
    auth.profile = {
      id: 'active-member-id',
      username: 'member',
      full_name: 'Active Member',
      created_at: new Date(0).toISOString(),
      role: 'member'
    }
  })

  it('uses the server-side direct-conversation RPC and surfaces access failures', async () => {
    rpcMock.mockResolvedValueOnce({ data: null, error: new Error('Membership denied') })
    const chat = useChatStore()

    await expect(chat.startDirectChat({
      id: 'target-member-id',
      username: 'target',
      full_name: 'Target Member',
      created_at: new Date(0).toISOString()
    })).rejects.toThrow('Membership denied')

    expect(rpcMock).toHaveBeenCalledWith('create_or_get_direct_conversation', {
      target_user_id: 'target-member-id'
    })
  })

  it('creates polls through the atomic server-side RPC and surfaces database failures', async () => {
    rpcMock.mockResolvedValueOnce({ data: null, error: new Error('Poll creation denied') })
    const fun = useFunStore()

    await expect(fun.createPoll('Choose a day', ['Friday', 'Saturday'])).rejects.toThrow('Poll creation denied')

    expect(rpcMock).toHaveBeenCalledWith('create_community_poll', {
      poll_question: 'Choose a day',
      option_texts: ['Friday', 'Saturday']
    })
  })
})
