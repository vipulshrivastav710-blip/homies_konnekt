<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useChatStore } from '../stores/chat'
import { useAuthStore } from '../stores/auth'
import { uploadMedia } from '../lib/storage'
import { 
  Send, 
  Image, 
  Smile, 
  Users, 
  Plus, 
  Search, 
  CheckCheck,
  MoreVertical,
  X
} from 'lucide-vue-next'

const chatStore = useChatStore()
const auth = useAuthStore()
const loadError = ref<string | null>(null)
const imageInput = ref<HTMLInputElement | null>(null)

onMounted(async () => {
  try {
    await Promise.all([chatStore.fetchConversations(), chatStore.fetchAvailableMembers()])
    if (chatStore.activeConversationId) {
      await chatStore.selectConversation(chatStore.activeConversationId)
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to load conversations.'
  }
})

onUnmounted(() => {
  chatStore.unsubscribe()
})

const messageText = ref('')
const showNewGroupModal = ref(false)
const newGroupName = ref('')
const selectedMembers = ref<string[]>([])
const searchQuery = ref('')
const messagesContainer = ref<HTMLElement | null>(null)

const activeMessages = computed(() => {
  return chatStore.messages[chatStore.activeConversationId] || []
})

const filteredConversations = computed(() => {
  if (!searchQuery.value.trim()) return chatStore.conversations
  const q = searchQuery.value.toLowerCase()
  return chatStore.conversations.filter(c => 
    c.name?.toLowerCase().includes(q) || 
    c.members.some(m => m.username.toLowerCase().includes(q))
  )
})

async function handleSendMessage() {
  if (!messageText.value.trim()) return

  const text = messageText.value.trim()
  try {
    await chatStore.sendMessage(text)
    messageText.value = ''
    await nextTick()
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to send the message.'
  }
}

async function handleSelectConversation(conversationId: string) {
  try {
    await chatStore.selectConversation(conversationId)
    loadError.value = null
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to open the conversation.'
  }
}

function handleSendImage() {
  imageInput.value?.click()
}

async function handleImageSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !auth.profile || !chatStore.activeConversationId) return

  try {
    const upload = await uploadMedia('chat-media', auth.profile.id, file, chatStore.activeConversationId)
    if (upload.error || !upload.path) throw new Error(upload.error || 'Unable to upload private chat media.')
    await chatStore.sendMessage('Shared a photo', upload.url, 'image', upload.path)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to upload the image.'
  }
}

async function handleCreateGroup() {
  if (!newGroupName.value.trim() || selectedMembers.value.length === 0) return

  const membersToInclude = chatStore.availableMembers.filter(profile => selectedMembers.value.includes(profile.id))
  try {
    await chatStore.createGroup(newGroupName.value.trim(), membersToInclude)
    newGroupName.value = ''
    selectedMembers.value = []
    showNewGroupModal.value = false
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to create the group.'
  }
}

function toggleMemberSelection(id: string) {
  if (selectedMembers.value.includes(id)) {
    selectedMembers.value = selectedMembers.value.filter(m => m !== id)
  } else {
    selectedMembers.value.push(id)
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
    <div class="glass-panel rounded-3xl border border-chocolate-800/80 overflow-hidden shadow-2xl h-[calc(100vh-140px)] min-h-[550px] grid grid-cols-1 md:grid-cols-12">
      
      <!-- Left Panel: Conversations List (4 cols) -->
      <div class="md:col-span-4 border-r border-chocolate-800/80 flex flex-col bg-chocolate-950/40">
        
        <!-- Header & Search -->
        <div class="p-4 border-b border-chocolate-800/80 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="font-display font-bold text-lg text-cream-50 flex items-center gap-2">
              Messages
            </h2>
            <button 
              @click="showNewGroupModal = true"
              class="p-2 rounded-xl bg-chocolate-800/60 hover:bg-chocolate-800 text-mint-400 transition-colors"
              title="Create New Group"
            >
              <Plus class="w-5 h-5" />
            </button>
          </div>

          <!-- Search Input -->
          <div class="relative">
            <Search class="w-4 h-4 text-cream-400 absolute left-3 top-2.5" />
            <input 
              v-model="searchQuery"
              type="text" 
              placeholder="Search conversations..."
              class="w-full bg-chocolate-900/80 border border-chocolate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-cream-100 placeholder-cream-400/50 focus:outline-none focus:border-mint-400"
            />
          </div>
        </div>

        <!-- Conversations List Items -->
        <div class="flex-1 overflow-y-auto divide-y divide-chocolate-900/40">
          <div 
            v-for="conv in filteredConversations" 
            :key="conv.id"
            @click="handleSelectConversation(conv.id)"
            class="p-3.5 flex items-center gap-3 cursor-pointer hover:bg-chocolate-900/50 transition-colors"
            :class="chatStore.activeConversationId === conv.id ? 'bg-chocolate-900/80 border-l-4 border-mint-400' : ''"
          >
            <div class="relative">
              <img 
                :src="conv.image_url || '/assets/logo.jpg'" 
                class="w-12 h-12 rounded-2xl object-cover border border-chocolate-700 shrink-0" 
              />
              <span 
                v-if="conv.is_group"
                class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-mint-500 text-chocolate-950 flex items-center justify-center text-[9px] font-bold"
              >
                HQ
              </span>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between">
                <h4 class="font-display font-semibold text-xs text-cream-50 truncate">
                  {{ conv.name }}
                </h4>
                <span class="text-[10px] text-cream-400/60">
                  {{ conv.last_message ? 'Just now' : '' }}
                </span>
              </div>
              <p class="text-xs text-cream-300/70 truncate mt-0.5">
                {{ conv.last_message?.content || 'No messages yet' }}
              </p>
            </div>

            <span 
              v-if="conv.unread_count && conv.unread_count > 0"
              class="w-5 h-5 rounded-full bg-mint-400 text-chocolate-950 text-[10px] font-bold flex items-center justify-center shrink-0"
            >
              {{ conv.unread_count }}
            </span>
          </div>
        </div>

      </div>

      <!-- Right Panel: Active Chat Stream (8 cols) -->
      <div class="md:col-span-8 flex flex-col bg-chocolate-950/20">
        <p v-if="loadError || chatStore.errorMessage" class="px-4 py-2 text-xs text-rose-300">
          {{ loadError || chatStore.errorMessage }}
        </p>
        
        <!-- Active Chat Header -->
        <div class="p-4 border-b border-chocolate-800/80 flex items-center justify-between glass-panel">
          <div class="flex items-center gap-3">
            <img 
              :src="chatStore.currentConversation?.image_url || '/assets/logo.jpg'" 
              class="w-10 h-10 rounded-2xl object-cover border border-mint-400/40" 
            />
            <div>
              <h3 class="font-display font-bold text-sm text-cream-50">
                {{ chatStore.currentConversation?.name }}
              </h3>
              <p class="text-[11px] text-mint-400/80 flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-mint-400 animate-pulse"></span>
                <span>{{ chatStore.currentConversation?.members?.length || 2 }} Homies Connected</span>
              </p>
            </div>
          </div>

          <button class="p-2 rounded-xl text-cream-300 hover:text-white hover:bg-chocolate-800/60">
            <MoreVertical class="w-5 h-5" />
          </button>
        </div>

        <!-- Messages Bubble Stream -->
        <div 
          ref="messagesContainer"
          class="flex-1 p-4 overflow-y-auto space-y-4"
        >
          <!-- Security Notice -->
          <div class="text-center my-2">
            <span class="inline-block px-3 py-1 rounded-full bg-chocolate-900/60 border border-chocolate-800 text-[10px] text-cream-300/80 font-medium">
              🔒 Private to conversation members. This chat is not end-to-end encrypted.
            </span>
          </div>

          <div 
            v-for="msg in activeMessages" 
            :key="msg.id"
            class="flex items-end gap-2.5"
            :class="msg.sender_id === auth.profile?.id ? 'justify-end' : 'justify-start'"
          >
            <!-- Other User Avatar -->
            <img 
              v-if="msg.sender_id !== auth.profile?.id"
              :src="msg.sender?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'" 
              class="w-7 h-7 rounded-full object-cover shrink-0 mb-1" 
            />

            <!-- Bubble -->
            <div 
              class="max-w-[75%] rounded-3xl p-3.5 text-xs shadow-md space-y-1.5"
              :class="msg.sender_id === auth.profile?.id 
                ? 'bg-gradient-to-r from-chocolate-600 to-chocolate-700 text-cream-50 rounded-br-sm border border-chocolate-500/30' 
                : 'bg-chocolate-900/90 text-cream-100 rounded-bl-sm border border-chocolate-800'"
            >
              <!-- Sender Name for groups -->
              <p 
                v-if="msg.sender_id !== auth.profile?.id && chatStore.currentConversation?.is_group"
                class="font-bold text-[11px] text-mint-400"
              >
                {{ msg.sender?.full_name }}
              </p>

              <!-- Image Media if present -->
              <div v-if="msg.media_url" class="rounded-2xl overflow-hidden my-1">
                <img :src="msg.media_url" class="w-full max-h-60 object-cover" />
              </div>

              <!-- Message Text -->
              <p class="leading-relaxed whitespace-pre-wrap">{{ msg.content }}</p>

              <!-- Timestamp & Delivery status -->
              <div class="flex items-center justify-end gap-1 text-[9px] text-cream-300/60 pt-0.5">
                <span>Just now</span>
                <CheckCheck class="w-3 h-3 text-mint-400" />
              </div>
            </div>
          </div>
        </div>

        <!-- Input Bar -->
        <div class="p-3 border-t border-chocolate-800/80 glass-panel">
          <div class="flex items-center gap-2">
            <input
              ref="imageInput"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              class="hidden"
              @change="handleImageSelected"
            />
            <button 
              @click="handleSendImage"
              :disabled="!chatStore.currentConversation"
              class="p-2 rounded-xl text-cream-300 hover:text-mint-400 hover:bg-chocolate-800/60 transition-colors"
              title="Attach Photo"
            >
              <Image class="w-5 h-5" />
            </button>

            <div class="flex-1 relative">
              <input 
                v-model="messageText"
                @keyup.enter="handleSendMessage"
                type="text" 
                placeholder="Message your homies..."
                :disabled="!chatStore.currentConversation"
                class="w-full bg-chocolate-900 border border-chocolate-800 rounded-full px-4 py-2.5 text-xs text-cream-50 placeholder-cream-400/50 focus:outline-none focus:border-mint-400"
              />
            </div>

            <button 
              @click="handleSendMessage"
              :disabled="!messageText.trim() || !chatStore.currentConversation"
              class="w-10 h-10 rounded-full bg-mint-500 hover:bg-mint-400 text-chocolate-950 flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-glow-mint shrink-0"
            >
              <Send class="w-4 h-4 ml-0.5" />
            </button>
          </div>
        </div>

      </div>

    </div>

    <!-- Create Group Modal -->
    <div 
      v-if="showNewGroupModal"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="w-full max-w-md glass-panel-glow rounded-3xl p-6 border border-chocolate-700 text-cream-100">
        <div class="flex items-center justify-between pb-4 border-b border-chocolate-800">
          <h3 class="font-display font-bold text-base text-cream-50">Create Homies Group</h3>
          <button @click="showNewGroupModal = false" class="p-1 rounded-full hover:bg-chocolate-800">
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="py-4 space-y-4">
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Group Name</label>
            <input 
              v-model="newGroupName"
              type="text" 
              placeholder="e.g. Weekend Crew, Secret Plans 🤫"
              class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400"
            />
          </div>

          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-2">Select Members to Invite</label>
            <div class="space-y-2 max-h-48 overflow-y-auto">
              <div 
                v-for="p in chatStore.availableMembers"
                :key="p.id"
                @click="toggleMemberSelection(p.id)"
                class="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-chocolate-800/60"
                :class="selectedMembers.includes(p.id) ? 'bg-mint-500/10 border border-mint-500/30' : ''"
              >
                <div class="flex items-center gap-2.5">
                  <img :src="p.avatar_url" class="w-8 h-8 rounded-full object-cover" />
                  <span class="text-xs font-medium text-cream-100">{{ p.full_name }}</span>
                </div>
                <input 
                  type="checkbox" 
                  :checked="selectedMembers.includes(p.id)" 
                  class="rounded accent-mint-500" 
                />
              </div>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-chocolate-800 flex justify-end gap-2">
          <button 
            @click="showNewGroupModal = false"
            class="px-4 py-2 rounded-xl text-xs font-medium text-cream-300 hover:bg-chocolate-800"
          >
            Cancel
          </button>
          <button 
            @click="handleCreateGroup"
            :disabled="!newGroupName.trim() || selectedMembers.length === 0"
            class="px-5 py-2 rounded-xl bg-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint disabled:opacity-50"
          >
            Create Group
          </button>
        </div>
      </div>
    </div>

  </div>
</template>
