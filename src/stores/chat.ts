import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_CONVERSATIONS, SEED_PROFILES } from '../lib/mockData'
import { Conversation, Message, Profile } from '../types'
import { useAuthStore } from './auth'
import type { RealtimeChannel } from '@supabase/supabase-js'

export const useChatStore = defineStore('chat', () => {
  const conversations = ref<Conversation[]>(JSON.parse(JSON.stringify(SEED_CONVERSATIONS)))
  const activeConversationId = ref<string>(SEED_CONVERSATIONS[0].id)
  const messages = ref<Record<string, Message[]>>({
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
  })

  const isTyping = ref<Record<string, boolean>>({})
  const currentConversation = ref<Conversation | null>(conversations.value[0])
  let activeRealtimeChannel: RealtimeChannel | null = null

  function selectConversation(id: string) {
    activeConversationId.value = id
    const found = conversations.value.find(c => c.id === id)
    if (found) {
      currentConversation.value = found
      found.unread_count = 0
    }

    if (isSupabaseConfigured) {
      fetchMessagesForConversation(id)
      subscribeToConversation(id)
    }
  }

  async function fetchMessagesForConversation(convId: string) {
    if (!isSupabaseConfigured) return

    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles(*)
        `)
        .eq('conversation_id', convId)
        .order('created_at', { ascending: true })

      if (!error && data) {
        messages.value[convId] = data
      }
    } catch (err) {
      console.warn('Fetch messages error:', err)
    }
  }

  function subscribeToConversation(convId: string) {
    if (!isSupabaseConfigured) return

    // Clean up previous subscription to prevent memory leaks
    if (activeRealtimeChannel) {
      supabase.removeChannel(activeRealtimeChannel)
      activeRealtimeChannel = null
    }

    activeRealtimeChannel = supabase
      .channel(`chat:${convId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${convId}`
        },
        async (payload) => {
          const auth = useAuthStore()
          // If the message was sent by someone else, load author details and append
          if (payload.new && payload.new.sender_id !== auth.profile?.id) {
            const { data: senderProf } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', payload.new.sender_id)
              .single()

            const incomingMessage: Message = {
              ...(payload.new as Message),
              sender: senderProf || undefined
            }

            if (!messages.value[convId]) {
              messages.value[convId] = []
            }

            // Deduplicate if already present
            if (!messages.value[convId].some(m => m.id === incomingMessage.id)) {
              messages.value[convId].push(incomingMessage)
            }
          }
        }
      )
      .subscribe()
  }

  function unsubscribe() {
    if (activeRealtimeChannel) {
      supabase.removeChannel(activeRealtimeChannel)
      activeRealtimeChannel = null
    }
  }

  async function sendMessage(content: string, mediaUrl?: string, mediaType: Message['media_type'] = 'text') {
    const auth = useAuthStore()
    if (!auth.profile) return
    const convId = activeConversationId.value

    const tempId = 'msg-' + Date.now()
    const newMsg: Message = {
      id: tempId,
      conversation_id: convId,
      sender_id: auth.profile.id,
      sender: auth.profile,
      content,
      media_url: mediaUrl,
      media_type: mediaType,
      created_at: new Date().toISOString()
    }

    if (!messages.value[convId]) {
      messages.value[convId] = []
    }
    messages.value[convId].push(newMsg)

    // Update conversation last message optimistically
    const conv = conversations.value.find(c => c.id === convId)
    if (conv) {
      conv.last_message = newMsg
      conv.last_message_at = newMsg.created_at
    }

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('messages')
          .insert({
            conversation_id: convId,
            sender_id: auth.profile.id,
            content,
            media_url: mediaUrl,
            media_type: mediaType
          })
          .select(`*, sender:profiles(*)`)
          .single()

        if (error) throw error
        if (data) {
          // Replace temp msg with confirmed message
          const idx = messages.value[convId].findIndex(m => m.id === tempId)
          if (idx !== -1) {
            messages.value[convId][idx] = data
          }
        }
      } catch (err) {
        // Rollback
        messages.value[convId] = messages.value[convId].filter(m => m.id !== tempId)
        console.error('Failed to send message, rolled back:', err)
        throw err
      }
    }
  }

  function startDirectChat(targetUser: Profile) {
    let existing = conversations.value.find(
      c => !c.is_group && c.members.some(m => m.id === targetUser.id)
    )

    if (!existing) {
      const auth = useAuthStore()
      existing = {
        id: 'conv-dm-' + targetUser.username,
        is_group: false,
        name: targetUser.full_name,
        image_url: targetUser.avatar_url,
        created_by: auth.profile?.id,
        last_message_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        members: [auth.profile!, targetUser],
        unread_count: 0
      }
      conversations.value.unshift(existing)
      messages.value[existing.id] = []
    }

    selectConversation(existing.id)
  }

  function createGroup(name: string, selectedMembers: Profile[], imageUrl?: string) {
    const auth = useAuthStore()
    const newGroup: Conversation = {
      id: 'conv-grp-' + Date.now(),
      is_group: true,
      name,
      image_url: imageUrl || '/assets/logo.jpg',
      created_by: auth.profile?.id,
      last_message_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      members: [auth.profile!, ...selectedMembers],
      unread_count: 0
    }

    conversations.value.unshift(newGroup)
    messages.value[newGroup.id] = [
      {
        id: 'msg-init-' + Date.now(),
        conversation_id: newGroup.id,
        sender_id: auth.profile?.id || 'vipul',
        sender: auth.profile || SEED_PROFILES[0],
        content: `Created group "${name}" 🎉`,
        media_type: 'text',
        created_at: new Date().toISOString()
      }
    ]
    selectConversation(newGroup.id)
  }

  return {
    conversations,
    activeConversationId,
    currentConversation,
    messages,
    isTyping,
    selectConversation,
    sendMessage,
    startDirectChat,
    createGroup,
    unsubscribe
  }
})
