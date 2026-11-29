<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useFeedStore } from '../stores/feed'
import { useAuthStore } from '../stores/auth'
import { useEventsStore } from '../stores/events'
import StoriesBar from '../components/StoriesBar.vue'
import PostCard from '../components/PostCard.vue'
import CreatePostModal from '../components/CreatePostModal.vue'
import StoryViewerModal from '../components/StoryViewerModal.vue'
import { 
  PlusCircle, 
  Sparkles, 
  Calendar, 
  Cake, 
  MapPin, 
  TrendingUp, 
  Users, 
  Bookmark,
  ShieldAlert
} from 'lucide-vue-next'

const feedStore = useFeedStore()
const auth = useAuthStore()
const eventsStore = useEventsStore()

const showCreateModal = ref(false)
const loadError = ref<string | null>(null)
const viewingStoryIndex = ref<number | null>(null)
const activeTab = ref<'circle' | 'trending' | 'saved'>('circle')

const filteredPosts = computed(() => {
  if (activeTab.value === 'saved') {
    return feedStore.posts.filter(p => feedStore.savedPostIds.includes(p.id))
  }
  return feedStore.posts
})

onMounted(async () => {
  try {
    await Promise.all([feedStore.fetchFeed(), eventsStore.fetchEvents()])
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to load the feed.'
  }
})

async function handleAddStory() {
  const url = prompt('Enter image URL for your 24h Homies Moment:', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80')
  if (url) {
    const caption = prompt('Add an optional caption:') || ''
    try {
      await feedStore.createStory(url, caption)
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : 'Unable to create the story.'
    }
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
    <p v-if="loadError" class="mb-4 text-xs text-rose-300">{{ loadError }}</p>
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      <!-- Left / Main Feed Column (8 cols on desktop) -->
      <main class="lg:col-span-8">
        
        <!-- Stories Carousel Bar -->
        <StoriesBar 
          @select-story="(idx) => viewingStoryIndex = idx"
          @add-story="handleAddStory"
        />

        <!-- Feed Filter Tabs (matching mobile aesthetic pill design) -->
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-2 p-1 bg-chocolate-900/60 rounded-full border border-chocolate-800/80">
            <button 
              @click="activeTab = 'circle'"
              class="px-4 py-1.5 rounded-full text-xs font-semibold transition-all"
              :class="activeTab === 'circle' ? 'bg-mint-500 text-chocolate-950 shadow-glow-mint' : 'text-cream-300 hover:text-white'"
            >
              Homies Circle
            </button>
            <button 
              @click="activeTab = 'trending'"
              class="px-4 py-1.5 rounded-full text-xs font-semibold transition-all"
              :class="activeTab === 'trending' ? 'bg-mint-500 text-chocolate-950 shadow-glow-mint' : 'text-cream-300 hover:text-white'"
            >
              Discover
            </button>
            <button 
              @click="activeTab = 'saved'"
              class="px-4 py-1.5 rounded-full text-xs font-semibold transition-all"
              :class="activeTab === 'saved' ? 'bg-mint-500 text-chocolate-950 shadow-glow-mint' : 'text-cream-300 hover:text-white'"
            >
              Saved
            </button>
          </div>

          <button 
            @click="showCreateModal = true"
            class="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-chocolate-600 to-mint-600 hover:from-chocolate-500 hover:to-mint-500 text-cream-50 text-xs font-bold shadow-lg transition-all active:scale-95"
          >
            <PlusCircle class="w-4 h-4" />
            <span>Create Post</span>
          </button>
        </div>

        <!-- Create Quick Post Box -->
        <div 
          @click="showCreateModal = true"
          class="glass-panel rounded-3xl p-4 border border-chocolate-800/80 mb-6 flex items-center gap-3 cursor-pointer hover:border-mint-500/40 transition-colors"
        >
          <img 
            :src="auth.profile?.avatar_url" 
            class="w-10 h-10 rounded-full object-cover ring-1 ring-mint-400" 
          />
          <div class="flex-1 bg-chocolate-900/80 rounded-2xl px-4 py-2.5 text-xs text-cream-400/70 border border-chocolate-800">
            Share what's on your mind with the homies...
          </div>
          <button class="p-2 rounded-xl bg-mint-500/20 text-mint-400 hover:bg-mint-500/30">
            <Sparkles class="w-4 h-4" />
          </button>
        </div>

        <!-- Posts List -->
        <div v-if="filteredPosts.length > 0" class="space-y-4">
          <PostCard 
            v-for="post in filteredPosts" 
            :key="post.id" 
            :post="post" 
          />
        </div>

        <div v-else class="text-center py-16 glass-panel rounded-3xl border border-chocolate-800">
          <Bookmark class="w-10 h-10 text-cream-400/40 mx-auto mb-3" />
          <h4 class="font-display font-bold text-cream-200">No posts saved yet</h4>
          <p class="text-xs text-cream-400/60 mt-1">Tap the bookmark icon on any post to save it here.</p>
        </div>

      </main>

      <!-- Right Sidebar (4 cols on desktop) -->
      <aside class="hidden lg:block lg:col-span-4 space-y-6">
        
        <!-- Founder VIPUL Welcome Card -->
        <div class="glass-panel-glow rounded-3xl p-5 border border-chocolate-700/80 relative overflow-hidden">
          <div class="relative z-10">
            <div class="flex items-center justify-between mb-3">
              <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-mint-500/20 text-mint-300 border border-mint-500/30">
                Founder's Haven
              </span>
              <router-link 
                v-if="auth.isStaff" 
                to="/admin" 
                class="text-xs font-semibold text-mint-400 hover:underline flex items-center gap-1"
              >
                <ShieldAlert class="w-3.5 h-3.5" />
                Admin
              </router-link>
            </div>
            <h3 class="font-display font-bold text-base text-cream-50 leading-tight">
              Homies Connect
            </h3>
            <p class="text-xs text-cream-300/80 font-script italic mt-1">
              "Stay Connected With Your Loved Ones."
            </p>
            <p class="text-xs text-cream-200/90 mt-3 leading-relaxed">
              Curated exclusively for our circle of friends. Private, authentic, and invite-only.
            </p>
          </div>
          <div class="absolute -right-6 -bottom-6 w-28 h-28 bg-mint-500/10 rounded-full blur-2xl pointer-events-none"></div>
        </div>

        <!-- Upcoming Meetups & Plans -->
        <div class="glass-panel rounded-3xl p-5 border border-chocolate-800/80">
          <div class="flex items-center justify-between mb-4">
            <h4 class="font-display font-semibold text-sm text-cream-50 flex items-center gap-2">
              <Calendar class="w-4 h-4 text-mint-400" />
              Upcoming Meetups
            </h4>
            <router-link to="/events" class="text-xs text-mint-400 hover:underline">
              See All
            </router-link>
          </div>

          <div class="space-y-3">
            <div 
              v-for="evt in eventsStore.events.slice(0, 2)" 
              :key="evt.id"
              class="p-3 rounded-2xl bg-chocolate-900/60 border border-chocolate-800/80 hover:border-chocolate-700 transition-colors"
            >
              <div class="flex items-start justify-between gap-2">
                <h5 class="font-display font-semibold text-xs text-cream-50 line-clamp-1">
                  {{ evt.title }}
                </h5>
                <span class="text-[10px] text-mint-400 font-bold px-1.5 py-0.5 rounded bg-mint-500/10 shrink-0">
                  {{ evt.going_count }} Going
                </span>
              </div>
              <div class="flex items-center gap-1.5 text-[11px] text-cream-400/80 mt-1.5">
                <MapPin class="w-3 h-3 text-amber-400 shrink-0" />
                <span class="truncate">{{ evt.location_name }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Birthday Celebrations -->
        <div class="glass-panel rounded-3xl p-5 border border-chocolate-800/80">
          <div class="flex items-center gap-2 mb-3">
            <Cake class="w-4 h-4 text-rose-400" />
            <h4 class="font-display font-semibold text-sm text-cream-50">
              Birthday Celebrations
            </h4>
          </div>
          <div class="p-3.5 rounded-2xl bg-gradient-to-tr from-chocolate-900 via-chocolate-850 to-chocolate-800 border border-chocolate-700/60">
            <p class="text-xs font-semibold text-cream-100 flex items-center gap-1.5">
              🎉 Vipul's Birthday
            </p>
            <p class="text-[11px] text-cream-300/80 mt-1">
              Coming up in 4 days! Big backyard barbecue & celebration organized.
            </p>
          </div>
        </div>

      </aside>

    </div>

    <!-- Modals -->
    <CreatePostModal 
      v-if="showCreateModal" 
      @close="showCreateModal = false" 
    />

    <StoryViewerModal 
      v-if="viewingStoryIndex !== null"
      :stories="feedStore.stories"
      :initial-index="viewingStoryIndex"
      @close="viewingStoryIndex = null"
    />

  </div>
</template>
