<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { Home, Compass, PlusCircle, Sparkles, User } from 'lucide-vue-next'

const route = useRoute()
const auth = useAuthStore()

defineEmits<{
  (e: 'open-create'): void
}>()
</script>

<template>
  <div class="fixed bottom-0 left-0 right-0 z-40 p-3 sm:hidden pointer-events-none">
    <div class="max-w-md mx-auto pointer-events-auto">
      <nav class="glass-panel-glow bg-chocolate-950/90 rounded-full border border-chocolate-700/80 px-4 py-2.5 flex items-center justify-around shadow-2xl backdrop-blur-xl">
        
        <!-- Home / Feed -->
        <router-link 
          to="/" 
          class="flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all"
          :class="route.name === 'feed' ? 'text-mint-400 scale-105' : 'text-cream-300/70 hover:text-cream-100'"
        >
          <Home class="w-5 h-5" />
          <span class="text-[10px] font-medium">Home</span>
        </router-link>

        <!-- Explore / Discover -->
        <router-link 
          to="/fun" 
          class="flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all"
          :class="route.name === 'fun' ? 'text-mint-400 scale-105' : 'text-cream-300/70 hover:text-cream-100'"
        >
          <Compass class="w-5 h-5" />
          <span class="text-[10px] font-medium">Explore</span>
        </router-link>

        <!-- Center Create (+) Button -->
        <button 
          @click="$emit('open-create')"
          class="flex items-center justify-center w-11 h-11 -mt-4 rounded-full bg-gradient-to-tr from-chocolate-600 via-chocolate-500 to-mint-500 text-cream-50 shadow-lg shadow-mint-500/20 border-2 border-chocolate-950 active:scale-95 transition-transform"
        >
          <PlusCircle class="w-6 h-6 text-cream-50" />
        </button>

        <!-- Moments / Play -->
        <router-link 
          to="/moments" 
          class="flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all"
          :class="route.name === 'moments' ? 'text-mint-400 scale-105' : 'text-cream-300/70 hover:text-cream-100'"
        >
          <Sparkles class="w-5 h-5" />
          <span class="text-[10px] font-medium">Moments</span>
        </router-link>

        <!-- Profile -->
        <router-link 
          :to="'/profile/' + auth.profile?.username" 
          class="flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all"
          :class="route.name === 'profile' ? 'text-mint-400 scale-105' : 'text-cream-300/70 hover:text-cream-100'"
        >
          <User class="w-5 h-5" />
          <span class="text-[10px] font-medium">Profile</span>
        </router-link>

      </nav>
    </div>
  </div>
</template>
