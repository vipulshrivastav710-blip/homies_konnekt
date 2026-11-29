import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_CONVERSATIONS, SEED_PROFILES } from '../lib/mockData'
import type { Conversation, Message, Profile } from '../types'
import { useAuthStore } from './auth'
import type { RealtimeChannel } from '@supabase/supabase-js'

function isStoragePath(value: string) {
  return !/^https?:\/\//i.test(value) && !value.startsWith('blob:')
}

function unwrapRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value
}

export const useChatStore = defineStore('chat', () => {
  const usePreviewData = import.meta.env.DEV && !isSupabaseConfigured
  const conversations = ref<Conversation[]>(
    usePreviewData ? JSON.parse(JSON.stringify(SEED_CONVERSATIONS)) : []
  )
  const activeConversationId = ref<string>(usePreviewData ? SEED_CONVERSATIONS[0]?.id || '' : '')
  const messages = ref<Record<string, Message[]>>(usePreviewData ? {
    'conv-group-hq': [
      {
        id: 'msg-1',
        conversation_id: 'conv-group-hq',
        sender_id: 'vipul-founder-id',
        sender: SEED_PROFILES[0],
        content: 'Hey everyone! Welcome to our official Homies HQ group 🏠✨',
        media_type: 'text',
        created_at: new Date(Date.now() - 3600000 * 2).toISOString()
      },
      {
        id: 'msg-2',
        conversation_id: 'conv-group-hq',
        sender_id: 'user-roxy',
        sender: SEED_PROFILES[1],
        content: 'Love this chocolate & mint theme! Looks like a bespoke studio app 😍',
        media_type: 'text',
        created_at: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: 'msg-3',
        conversation_id: 'conv-group-hq',
        sender_id: 'user-ethan',
        sender: SEED_PROFILES[3],
        content: 'Who is down for dinner this Saturday at Kyle’s place? 🍕',
        media_type: 'text',
        created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString()
      }
    ],
    'conv-dm-roxy': [
      {
        id: 'msg-dm-1',
        conversation_id: 'conv-dm-roxy',
        sender_id: 'user-roxy',
        sender: SEED_PROFILES[1],
        content: 'I shared the edited photos in the shared album!',
        media_type: 'text',
        created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString()
      }
    ]
  } : {})
  const isTyping = ref<Record<string, boolean>>({})
  const currentConversation = ref<Conversation | null>(
    usePreviewData ? conversations.value[0] || null : null
  )
  const availableMembers = ref<Profile[]>([])
  const errorMessage = ref<string | null>(null)
  let activeRealtimeChannel: RealtimeChannel | null = null

  async function resolveMessage(row: Message): Promise<Message> {
    const message = { ...row }
    if (isSupabaseConfigured && message.media_url && message.media_type !== 'text' && isStoragePath(message.media_url)) {
      const { data, error } = await supabase.storage
        .from('chat-media')
        .createSignedUrl(message.media_url, 60 * 15)
      if (error) throw error
      message.media_url = data.signedUrl
    }
    return message
  }

  async function fetchAvailableMembers() {
    if (!isSupabaseConfigured) {
      availableMembers.value = usePreviewData
        ? SEED_PROFILES.filter(profile => profile.id !== useAuthStore().profile?.id)
        : []
      return
    }

    const auth = useAuthStore()
    if (!auth.profile) {
      availableMembers.value = []
      return
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', auth.profile.id)
      .order('full_name', { ascending: true })
    if (error) throw error
    availableMembers.value = (data || []) as Profile[]
  }

  async function fetchConversations() {
    if (!isSupabaseConfigured) return
    const auth = useAuthStore()
    if (!auth.profile) {
      conversations.value = []
      currentConversation.value = null
      activeConversationId.value = ''
      return
    }

    const { data: membershipRows, error: membershipError } = await supabase
      .from('conversation_members')
      .select('conversation_id, last_read_at, conversation:conversations!inner(*)')
      .eq('user_id', auth.profile.id)
    if (membershipError) throw membershipError

    const rows = membershipRows || []
    const conversationIds = rows.map(row => row.conversation_id)
    if (conversationIds.length === 0) {
      conversations.value = []
      activeConversationId.value = ''
      currentConversation.value = null
      return
    }

    const [memberResult, messageResult] = await Promise.all([
      supabase
        .from('conversation_members')
        .select('conversation_id, user_id, profile:profiles(*)')
        .in('conversation_id', conversationIds),
      supabase
        .from('messages')
        .select('id, conversation_id, sender_id, content, media_url, media_type, created_at')
        .in('conversation_id', conversationIds)
        .order('created_at', { ascending: false })
        .limit(250)
    ])
    if (memberResult.error) throw memberResult.error
    if (messageResult.error) throw messageResult.error

    const membersByConversation = new Map<string, Profile[]>()
    for (const row of memberResult.data || []) {
      const profile = unwrapRelation<Profile>(row.profile)
      if (!profile) continue
      const members = membersByConversation.get(row.conversation_id) || []
      members.push(profile)
      membersByConversation.set(row.conversation_id, members)
    }
    const latestMessageByConversation = new Map<string, Message>()
    for (const row of messageResult.data || []) {
      if (!latestMessageByConversation.has(row.conversation_id)) {
        latestMessageByConversation.set(row.conversation_id, row as Message)
      }
    }

    conversations.value = rows.map(row => {
      const conversation = unwrapRelation<Omit<Conversation, 'members'>>(row.conversation)
      const members = membersByConversation.get(row.conversation_id) || []
      const otherMember = members.find(member => member.id !== auth.profile?.id)
      const isGroup = Boolean(conversation?.is_group)
      return {
        ...conversation,
        id: row.conversation_id,
        is_group: isGroup,
        name: isGroup ? conversation?.name : otherMember?.full_name,
        image_url: isGroup ? conversation?.image_url : otherMember?.avatar_url,
        members,
        last_message: latestMessageByConversation.get(row.conversation_id),
        last_message_at: conversation?.last_message_at || conversation?.created_at || new Date().toISOString(),
        unread_count: 0
      } as Conversation
    }).sort((left, right) => right.last_message_at.localeCompare(left.last_message_at))

    const activeExists = conversations.value.some(item => item.id === activeConversationId.value)
    if (!activeExists) activeConversationId.value = conversations.value[0]?.id || ''
    currentConversation.value = conversations.value.find(item => item.id === activeConversationId.value) || null
  }

  async function fetchMessagesForConversation(conversationId: string) {
    if (!isSupabaseConfigured) return
    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:profiles(*)')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
    if (error) throw error
    messages.value[conversationId] = await Promise.all(
      (data || []).map(message => resolveMessage(message as Message))
    )
  }

  function subscribeToConversation(conversationId: string) {
    if (!isSupabaseConfigured) return
    if (activeRealtimeChannel) {
      void supabase.removeChannel(activeRealtimeChannel)
      activeRealtimeChannel = null
    }

    activeRealtimeChannel = supabase
      .channel(`chat:${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`
      }, async payload => {
        try {
          const row = payload.new as Message
          const auth = useAuthStore()
          if (row.sender_id === auth.profile?.id) return
          const { data: sender, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', row.sender_id)
            .single()
          if (error) throw error
          const incoming = await resolveMessage({ ...row, sender: sender as Profile })
          if (!messages.value[conversationId]) messages.value[conversationId] = []
          if (!messages.value[conversationId].some(message => message.id === incoming.id)) {
            messages.value[conversationId].push(incoming)
          }
          const conversation = conversations.value.find(item => item.id === conversationId)
          if (conversation) {
            conversation.last_message = incoming
            conversation.last_message_at = incoming.created_at
          }
        } catch (error) {
          errorMessage.value = error instanceof Error ? error.message : 'Unable to load an incoming message.'
        }
      })
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          errorMessage.value = 'The live chat connection could not be established.'
        }
      })
  }

  async function selectConversation(id: string) {
    activeConversationId.value = id
    const found = conversations.value.find(conversation => conversation.id === id)
    currentConversation.value = found || null
    if (!found) return

    if (isSupabaseConfigured) {
      await fetchMessagesForConversation(id)
      subscribeToConversation(id)
    }
  }

  function unsubscribe() {
    if (!activeRealtimeChannel) return
    void supabase.removeChannel(activeRealtimeChannel)
    activeRealtimeChannel = null
  }

  async function sendMessage(
    content: string,
    mediaUrl?: string,
    mediaType: Message['media_type'] = 'text',
    storagePath?: string
  ) {
    const auth = useAuthStore()
    if (!auth.profile) throw new Error('You must be signed in to send a message.')
    const conversationId = activeConversationId.value
    if (!conversationId) throw new Error('Select a conversation before sending a message.')

    const temporaryId = `msg-${Date.now()}`
    const message: Message = {
      id: temporaryId,
      conversation_id: conversationId,
      sender_id: auth.profile.id,
      sender: auth.profile,
      content,
      media_url: mediaUrl,
      media_type: mediaType,
      created_at: new Date().toISOString()
    }
    if (!messages.value[conversationId]) messages.value[conversationId] = []
    messages.value[conversationId].push(message)
    const conversation = conversations.value.find(item => item.id === conversationId)
    const previousLastMessage = conversation?.last_message
    const previousLastMessageAt = conversation?.last_message_at
    if (conversation) {
      conversation.last_message = message
      conversation.last_message_at = message.created_at
    }

    if (!isSupabaseConfigured) return message
    try {
      const { data, error } = await supabase.from('messages').insert({
        conversation_id: conversationId,
        sender_id: auth.profile.id,
        content,
        media_url: storagePath || mediaUrl,
        media_type: mediaType
      }).select('*, sender:profiles(*)').single()
      if (error) throw error
      const savedMessage = {
        ...(data as Message),
        media_url: mediaUrl || (data as Message).media_url
      }
      const messageList = messages.value[conversationId]
      const messageIndex = messageList.findIndex(item => item.id === temporaryId)
      if (messageIndex !== -1) messageList[messageIndex] = savedMessage
      if (conversation) conversation.last_message = savedMessage
      return savedMessage
    } catch (error) {
      messages.value[conversationId] = messages.value[conversationId].filter(item => item.id !== temporaryId)
      if (conversation) {
        conversation.last_message = previousLastMessage
        conversation.last_message_at = previousLastMessageAt || conversation.created_at
      }
      throw error
    }
  }

  async function startDirectChat(targetUser: Profile) {
    const auth = useAuthStore()
    if (!auth.profile) throw new Error('You must be signed in to start a conversation.')
    if (targetUser.id === auth.profile.id) throw new Error('You cannot start a conversation with yourself.')

    if (isSupabaseConfigured) {
      const { data: conversationId, error } = await supabase.rpc('create_or_get_direct_conversation', {
        target_user_id: targetUser.id
      })
      if (error) throw error
      await fetchConversations()
      await selectConversation(conversationId as string)
      return
    }

    let conversation = conversations.value.find(
      item => !item.is_group && item.members.some(member => member.id === targetUser.id)
    )
    if (!conversation) {
      conversation = {
        id: `conv-dm-${targetUser.username}`,
        is_group: false,
        name: targetUser.full_name,
        image_url: targetUser.avatar_url,
        created_by: auth.profile.id,
        last_message_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        members: [auth.profile, targetUser],
        unread_count: 0
      }
      conversations.value.unshift(conversation)
      messages.value[conversation.id] = []
    }
    await selectConversation(conversation.id)
  }

  async function createGroup(name: string, selectedMembers: Profile[], imageUrl?: string) {
    const auth = useAuthStore()
    if (!auth.profile) throw new Error('You must be signed in to create a group.')
    if (!name.trim() || selectedMembers.length === 0) {
      throw new Error('Enter a group name and select at least one member.')
    }

    if (isSupabaseConfigured) {
      const { data: conversationId, error } = await supabase.rpc('create_group_conversation', {
        group_name: name.trim(),
        member_ids: selectedMembers.map(member => member.id),
        group_image: imageUrl || null
      })
      if (error) throw error
      await fetchConversations()
      await selectConversation(conversationId as string)
      return conversations.value.find(conversation => conversation.id === conversationId)
    }

    const group: Conversation = {
      id: `conv-grp-${Date.now()}`,
      is_group: true,
      name: name.trim(),
      image_url: imageUrl || '/assets/logo.jpg',
      created_by: auth.profile.id,
      last_message_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      members: [auth.profile, ...selectedMembers],
      unread_count: 0
    }
    conversations.value.unshift(group)
    messages.value[group.id] = []
    await selectConversation(group.id)
    return group
  }

  return {
    conversations,
    activeConversationId,
    currentConversation,
    messages,
    isTyping,
    availableMembers,
    errorMessage,
    fetchConversations,
    fetchAvailableMembers,
    fetchMessagesForConversation,
    selectConversation,
    sendMessage,
    startDirectChat,
    createGroup,
    unsubscribe
  }
})
