<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useFeedStore } from '../stores/feed'
import { useAuthStore } from '../stores/auth'
import StoryViewerModal from '../components/StoryViewerModal.vue'
import { PlusCircle, Sparkles, Clock, Eye, Heart } from 'lucide-vue-next'

const feedStore = useFeedStore()
const auth = useAuthStore()

const activeViewerIndex = ref<number | null>(null)
const loadError = ref<string | null>(null)

onMounted(() => {
  void feedStore.fetchFeed().catch(error => {
    loadError.value = error instanceof Error ? error.message : 'Unable to load stories.'
  })
})

async function handleAddStory() {
  const url = prompt('Enter photo URL for your 24h story moment:', 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80')
  if (url) {
    const caption = prompt('Add caption (optional):') || ''
    try {
      await feedStore.createStory(url, caption)
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : 'Unable to create the story.'
    }
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <p v-if="loadError" class="mb-4 text-xs text-rose-300">{{ loadError }}</p>
    
    <!-- Header banner -->
    <div class="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-chocolate-700/80 mb-8 relative overflow-hidden">
      <div class="max-w-xl">
        <div class="flex items-center gap-2 mb-2">
          <Sparkles class="w-5 h-5 text-mint-400" />
          <span class="text-xs uppercase font-bold tracking-wider text-mint-400">Homies Moments</span>
        </div>
        <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-cream-50 leading-tight">
          24-Hour Disappearing Stories
        </h1>
        <p class="text-xs sm:text-sm text-cream-300/80 mt-2 leading-relaxed">
          Unfiltered moments from our day. Stories automatically vanish after 24 hours. Safe, fun, and private to our circle.
        </p>

        <div class="mt-5">
          <button 
            @click="handleAddStory"
            class="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-mint-500 to-mint-600 hover:from-mint-400 hover:to-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint transition-all flex items-center gap-2"
          >
            <PlusCircle class="w-4 h-4" />
            <span>Post a Moment</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Stories Grid Showcase -->
    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
      
      <!-- Create Story Tile -->
      <div 
        @click="handleAddStory"
        class="group relative aspect-[9/16] rounded-3xl overflow-hidden glass-panel border-2 border-dashed border-mint-500/40 hover:border-mint-400 flex flex-col items-center justify-center p-4 cursor-pointer transition-all hover:scale-[1.02]"
      >
        <div class="w-14 h-14 rounded-full bg-mint-500/10 text-mint-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
          <PlusCircle class="w-7 h-7" />
        </div>
        <h4 class="font-display font-bold text-xs text-cream-100 text-center">Add Your Moment</h4>
        <p class="text-[10px] text-cream-400/60 text-center mt-1">Disappears in 24h</p>
      </div>

      <!-- Active Stories Cards -->
      <div 
        v-for="(story, idx) in feedStore.stories"
        :key="story.id"
        @click="activeViewerIndex = idx"
        class="group relative aspect-[9/16] rounded-3xl overflow-hidden cursor-pointer shadow-xl border border-chocolate-800 hover:border-mint-400/60 transition-all hover:scale-[1.02]"
      >
        <!-- Story Background Image -->
        <img 
          :src="story.media_url" 
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
        />
        <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40"></div>

        <!-- Top Author Header -->
        <div class="absolute top-3 left-3 right-3 flex items-center gap-2 z-10">
          <img 
            :src="story.author?.avatar_url" 
            class="w-8 h-8 rounded-full object-cover ring-2 ring-mint-400" 
          />
          <div class="truncate">
            <p class="text-xs font-bold text-white truncate drop-shadow">{{ story.author?.full_name }}</p>
            <span class="text-[10px] text-cream-200/80 flex items-center gap-1">
              <Clock class="w-2.5 h-2.5" />
              24h
            </span>
          </div>
        </div>

        <!-- Bottom Caption & View count -->
        <div class="absolute bottom-3 left-3 right-3 z-10">
          <p v-if="story.caption" class="text-xs text-white font-medium line-clamp-2 drop-shadow mb-2">
            {{ story.caption }}
          </p>
          <div class="flex items-center justify-between text-[10px] text-cream-200/80">
            <span class="flex items-center gap-1">
              <Eye class="w-3 h-3 text-mint-400" />
              {{ story.views_count || 12 }} views
            </span>
            <span class="flex items-center gap-1">
              <Heart class="w-3 h-3 text-rose-400 fill-current" />
              React
            </span>
          </div>
        </div>
      </div>

    </div>

    <!-- Viewer Modal -->
    <StoryViewerModal 
      v-if="activeViewerIndex !== null"
      :stories="feedStore.stories"
      :initial-index="activeViewerIndex"
      @close="activeViewerIndex = null"
    />

  </div>
</template>
