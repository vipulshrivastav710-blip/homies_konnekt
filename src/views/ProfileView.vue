<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useFeedStore } from '../stores/feed'
import { useChatStore } from '../stores/chat'
import { SEED_PROFILES, VIPUL_PROFILE } from '../lib/mockData'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type { Profile } from '../types'
import PostCard from '../components/PostCard.vue'
import { 
  ShieldCheck, 
  Calendar, 
  MessageCircle, 
  UserPlus, 
  Settings, 
  MapPin, 
  Sparkles,
  Grid,
  Bookmark,
  Users
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const feedStore = useFeedStore()
const chatStore = useChatStore()
const profileError = ref<string | null>(null)
const fallbackProfile: Profile = {
  id: '',
  username: '',
  full_name: 'Member',
  created_at: new Date(0).toISOString()
}
const profileUser = ref<Profile>(auth.profile || fallbackProfile)

async function loadProfile() {
  const username = route.params.username as string | undefined
  profileError.value = null
  if (!username || username === auth.profile?.username) {
    profileUser.value = auth.profile || fallbackProfile
    return
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username.toLowerCase())
      .maybeSingle()
    if (error) {
      profileError.value = error.message
      return
    }
    if (!data) {
      profileError.value = 'This member profile was not found.'
      profileUser.value = auth.profile || fallbackProfile
      return
    }
    profileUser.value = data as Profile
    return
  }

  profileUser.value = SEED_PROFILES.find(profile => profile.username === username)
    || auth.profile
    || VIPUL_PROFILE
}

watch(() => route.params.username, () => {
  void loadProfile().catch(error => {
    profileError.value = error instanceof Error ? error.message : 'Unable to load this profile.'
  })
}, { immediate: true })

onMounted(() => {
  void Promise.all([chatStore.fetchAvailableMembers(), feedStore.fetchFeed()]).catch(error => {
    profileError.value = error instanceof Error ? error.message : 'Unable to load profile data.'
  })
})

const isOwnProfile = computed(() => profileUser.value.id === auth.profile?.id)

const userPosts = computed(() => {
  return feedStore.posts.filter(p => p.author_id === profileUser.value.id)
})

const activeTab = ref<'posts' | 'friends'>('posts')

async function startChatWithUser() {
  try {
    await chatStore.startDirectChat(profileUser.value)
    await router.push('/chat')
  } catch (error) {
    profileError.value = error instanceof Error ? error.message : 'Unable to start a conversation.'
  }
}

async function startChatWithMember(user: Profile) {
  try {
    await chatStore.startDirectChat(user)
    await router.push('/chat')
  } catch (error) {
    profileError.value = error instanceof Error ? error.message : 'Unable to start a conversation.'
  }
}
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <p v-if="profileError" class="mb-4 text-xs text-rose-300">{{ profileError }}</p>
    
    <!-- Profile Header Card -->
    <div class="glass-panel rounded-3xl overflow-hidden border border-chocolate-800 shadow-2xl mb-8">
      
      <!-- Cover Banner -->
      <div class="h-48 sm:h-64 relative bg-chocolate-900">
        <img 
          :src="profileUser.cover_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80'" 
          class="w-full h-full object-cover" 
        />
        <div class="absolute inset-0 bg-gradient-to-t from-chocolate-950 via-transparent to-black/30"></div>
      </div>

      <!-- Profile Avatar & Details Area -->
      <div class="px-6 pb-6 relative pt-0">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-4">
          
          <!-- Avatar with Online Ring -->
          <div class="relative">
            <img 
              :src="profileUser.avatar_url" 
              class="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl object-cover ring-4 ring-chocolate-950 shadow-2xl bg-chocolate-900" 
            />
            <span 
              v-if="profileUser.is_online"
              class="absolute bottom-2 right-2 w-4 h-4 rounded-full bg-mint-400 ring-4 ring-chocolate-950" 
            />
          </div>

          <!-- Action Buttons -->
          <div class="flex items-center gap-3">
            <button 
              v-if="!isOwnProfile"
              @click="startChatWithUser"
              class="px-5 py-2.5 rounded-2xl bg-mint-500 hover:bg-mint-400 text-chocolate-950 text-xs font-bold shadow-glow-mint flex items-center gap-2 transition-all"
            >
              <MessageCircle class="w-4 h-4" />
              <span>Direct Chat</span>
            </button>

            <button 
              v-if="!isOwnProfile"
              class="px-4 py-2.5 rounded-2xl glass-panel border border-chocolate-700 text-xs font-semibold text-cream-100 hover:border-mint-500/50 flex items-center gap-2 transition-colors"
            >
              <UserPlus class="w-4 h-4 text-mint-400" />
              <span>Friend</span>
            </button>

            <button 
              v-if="isOwnProfile"
              class="px-4 py-2.5 rounded-2xl glass-panel border border-chocolate-700 text-xs font-semibold text-cream-100 hover:border-mint-500/50 flex items-center gap-2 transition-colors"
            >
              <Settings class="w-4 h-4 text-mint-400" />
              <span>Edit Profile</span>
            </button>
          </div>

        </div>

        <!-- Name, Bio, Tags -->
        <div class="space-y-2">
          <div class="flex items-center gap-2">
            <h1 class="font-display font-extrabold text-xl sm:text-2xl text-cream-50">
              {{ profileUser.full_name }}
            </h1>
            <span 
              v-if="profileUser.role === 'super_admin'"
              class="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1"
            >
              <ShieldCheck class="w-3.5 h-3.5" />
              Founder & Super Admin
            </span>
            <span 
              v-else
              class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-chocolate-800 text-cream-300"
            >
              {{ profileUser.role || 'Member' }}
            </span>
          </div>

          <p class="text-xs text-mint-400 font-medium">@{{ profileUser.username }}</p>

          <p class="text-xs sm:text-sm text-cream-200 max-w-2xl leading-relaxed">
            {{ profileUser.bio || 'Living the dream with the homies.' }}
          </p>

          <div class="flex flex-wrap items-center gap-4 text-xs text-cream-400/80 pt-2">
            <span class="flex items-center gap-1.5">
              <Sparkles class="w-3.5 h-3.5 text-mint-400" />
              {{ profileUser.status_message || 'Vibing with the Homies' }}
            </span>
            <span class="flex items-center gap-1.5">
              <Calendar class="w-3.5 h-3.5 text-amber-400" />
              Joined circle in {{ new Date(profileUser.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) }}
            </span>
          </div>
        </div>

      </div>

    </div>

    <!-- Profile Tabs -->
    <div class="flex items-center gap-3 mb-6 border-b border-chocolate-800 pb-3">
      <button 
        @click="activeTab = 'posts'"
        class="flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition-all"
        :class="activeTab === 'posts' ? 'bg-mint-500 text-chocolate-950 shadow-glow-mint' : 'text-cream-300 hover:text-white'"
      >
        <Grid class="w-4 h-4" />
        <span>Posts ({{ userPosts.length }})</span>
      </button>

      <button 
        @click="activeTab = 'friends'"
        class="flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition-all"
        :class="activeTab === 'friends' ? 'bg-mint-500 text-chocolate-950 shadow-glow-mint' : 'text-cream-300 hover:text-white'"
      >
        <Users class="w-4 h-4" />
        <span>Homies Circle ({{ chatStore.availableMembers.length }})</span>
      </button>
    </div>

    <!-- Posts Feed Tab -->
    <div v-if="activeTab === 'posts'">
      <div v-if="userPosts.length > 0" class="space-y-4">
        <PostCard v-for="p in userPosts" :key="p.id" :post="p" />
      </div>
      <div v-else class="text-center py-12 glass-panel rounded-3xl border border-chocolate-800">
        <p class="text-xs text-cream-400">No posts published yet by this member.</p>
      </div>
    </div>

    <!-- Friends Circle Tab -->
    <div v-if="activeTab === 'friends'" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
      <div 
        v-for="friend in chatStore.availableMembers"
        :key="friend.id"
        class="glass-panel rounded-2xl p-4 border border-chocolate-800/80 flex items-center justify-between"
      >
        <router-link :to="'/profile/' + friend.username" class="flex items-center gap-3 group">
          <img :src="friend.avatar_url" class="w-10 h-10 rounded-full object-cover group-hover:ring-2 ring-mint-400 transition-all" />
          <div>
            <h4 class="font-display font-semibold text-xs text-cream-50 group-hover:text-mint-300">{{ friend.full_name }}</h4>
            <span class="text-[10px] text-cream-400/70">@{{ friend.username }}</span>
          </div>
        </router-link>

        <button 
          @click="startChatWithMember(friend)"
          class="p-2 rounded-xl bg-chocolate-800 hover:bg-mint-500 hover:text-chocolate-950 text-mint-400 transition-colors"
          title="Direct Message"
        >
          <MessageCircle class="w-4 h-4" />
        </button>
      </div>
    </div>

  </div>
</template>
