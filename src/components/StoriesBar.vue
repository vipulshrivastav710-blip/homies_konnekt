<script setup lang="ts">
import { ref } from 'vue'
import { useFeedStore } from '../stores/feed'
import { useAuthStore } from '../stores/auth'
import { Plus, Sparkles } from 'lucide-vue-next'

const feedStore = useFeedStore()
const auth = useAuthStore()

const emit = defineEmits<{
  (e: 'select-story', index: number): void
  (e: 'add-story'): void
}>()
</script>

<template>
  <div class="w-full glass-panel rounded-3xl p-4 border border-chocolate-800/80 mb-6 overflow-hidden">
    <div class="flex items-center justify-between mb-3 px-1">
      <div class="flex items-center gap-2">
        <Sparkles class="w-4 h-4 text-mint-400" />
        <h3 class="font-display font-semibold text-sm text-cream-100 tracking-wide">
          Homies Moments
        </h3>
        <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-mint-500/10 text-mint-400 border border-mint-500/20">
          24h Disappearing
        </span>
      </div>
    </div>

    <!-- Horizontal Scrollable Story Avatars -->
    <div class="flex items-center gap-4 overflow-x-auto pb-2 pt-1 no-scrollbar select-none">
      
      <!-- Your Story / Add Story -->
      <div class="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group" @click="$emit('add-story')">
        <div class="relative w-16 h-16 rounded-full p-0.5 border-2 border-dashed border-mint-400/60 group-hover:border-mint-400 transition-colors">
          <img 
            :src="auth.profile?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'" 
            class="w-full h-full rounded-full object-cover group-hover:scale-105 transition-transform" 
          />
          <div class="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-mint-400 text-chocolate-950 flex items-center justify-center shadow-md">
            <Plus class="w-3.5 h-3.5 stroke-[3]" />
          </div>
        </div>
        <span class="text-xs font-medium text-cream-200">You</span>
      </div>

      <!-- Friends Stories -->
      <div 
        v-for="(story, idx) in feedStore.stories" 
        :key="story.id"
        class="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
        @click="$emit('select-story', idx)"
      >
        <div class="relative w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-mint-400 to-chocolate-400 group-hover:shadow-glow-mint transition-all">
          <div class="w-full h-full rounded-full p-[2px] bg-chocolate-950">
            <img 
              :src="story.author?.avatar_url" 
              class="w-full h-full rounded-full object-cover group-hover:scale-105 transition-transform" 
            />
          </div>
        </div>
        <span class="text-xs font-medium text-cream-200 truncate max-w-[64px] text-center">
          {{ story.author?.username }}
        </span>
      </div>

    </div>
  </div>
</template>
