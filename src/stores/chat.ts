import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_CONVERSATIONS, SEED_PROFILES } from '../lib/mockData'
import { Conversation, Message, Profile } from '../types'
import { useAuthStore } from './auth'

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

  function selectConversation(id: string) {
    activeConversationId.value = id
    const found = conversations.value.find(c => c.id === id)
    if (found) {
      currentConversation.value = found
      found.unread_count = 0
    }
  }

  async function sendMessage(content: string, mediaUrl?: string, mediaType: Message['media_type'] = 'text') {
    const auth = useAuthStore()
    if (!auth.profile) return
    const convId = activeConversationId.value

    const newMsg: Message = {
      id: 'msg-' + Date.now(),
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

    // Update conversation last message
    const conv = conversations.value.find(c => c.id === convId)
    if (conv) {
      conv.last_message = newMsg
      conv.last_message_at = newMsg.created_at
    }

    if (isSupabaseConfigured) {
      await supabase.from('messages').insert({
        conversation_id: convId,
        sender_id: auth.profile.id,
        content,
        media_url: mediaUrl,
        media_type: mediaType
      })
    }
  }

  function startDirectChat(targetUser: Profile) {
    // Check if conversation already exists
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
    createGroup
  }
})
