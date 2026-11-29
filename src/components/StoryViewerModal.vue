<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { Story } from '../types'
import { X, Heart, MessageCircle, Send } from 'lucide-vue-next'
import confetti from 'canvas-confetti'

const props = defineProps<{
  stories: Story[]
  initialIndex: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const currentIndex = ref(props.initialIndex)
const progress = ref(0)
const replyText = ref('')
let timer: any = null

const currentStory = computed(() => props.stories[currentIndex.value])

function nextStory() {
  if (currentIndex.value < props.stories.length - 1) {
    currentIndex.value++
    resetProgress()
  } else {
    emit('close')
  }
}

function prevStory() {
  if (currentIndex.value > 0) {
    currentIndex.value--
    resetProgress()
  }
}

function resetProgress() {
  progress.value = 0
  clearInterval(timer)
  startTimer()
}

function startTimer() {
  timer = setInterval(() => {
    progress.value += 2
    if (progress.value >= 100) {
      nextStory()
    }
  }, 100) // 5 seconds total per story
}

function sendReaction(emoji: string) {
  confetti({
    particleCount: 25,
    spread: 60,
    origin: { y: 0.8 }
  })
}

function sendReply() {
  if (!replyText.value.trim()) return
  replyText.value = ''
  confetti({
    particleCount: 15,
    spread: 40,
    origin: { y: 0.8 }
  })
}

onMounted(() => {
  startTimer()
})

onUnmounted(() => {
  clearInterval(timer)
})
</script>

<template>
  <div class="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
    <!-- Story Card Container -->
    <div class="relative w-full max-w-sm h-[85vh] max-h-[750px] bg-chocolate-950 rounded-3xl overflow-hidden border border-chocolate-800 shadow-2xl flex flex-col justify-between">
      
      <!-- Media Background -->
      <img 
        :src="currentStory.media_url" 
        class="absolute inset-0 w-full h-full object-cover" 
      />
      <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/60"></div>

      <!-- Top Bars & Header -->
      <div class="relative z-10 p-4 space-y-3">
        <!-- Progress Bars -->
        <div class="flex items-center gap-1.5">
          <div 
            v-for="(s, idx) in stories" 
            :key="s.id"
            class="h-1 flex-1 bg-white/30 rounded-full overflow-hidden"
          >
            <div 
              class="h-full bg-mint-400 transition-all duration-100 ease-linear"
              :style="{
                width: idx < currentIndex ? '100%' : idx === currentIndex ? progress + '%' : '0%'
              }"
            />
          </div>
        </div>

        <!-- Author Info & Close Button -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <img 
              :src="currentStory.author?.avatar_url" 
              class="w-9 h-9 rounded-full object-cover ring-2 ring-mint-400"
            />
            <div>
              <p class="text-xs font-bold text-white leading-tight">
                {{ currentStory.author?.full_name }}
              </p>
              <span class="text-[10px] text-cream-300/80">
                @{{ currentStory.author?.username }} • 24h Story
              </span>
            </div>
          </div>

          <button 
            @click="$emit('close')"
            class="w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/70"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
      </div>

      <!-- Click Navigation Zones (Left & Right) -->
      <div class="absolute inset-0 flex z-0">
        <div class="w-1/3 h-full cursor-pointer" @click="prevStory"></div>
        <div class="w-2/3 h-full cursor-pointer" @click="nextStory"></div>
      </div>

      <!-- Bottom Caption & Interactive Reactions -->
      <div class="relative z-10 p-4 space-y-3">
        <p v-if="currentStory.caption" class="text-sm text-cream-100 font-medium leading-relaxed drop-shadow-md">
          {{ currentStory.caption }}
        </p>

        <!-- Quick Reactions -->
        <div class="flex items-center justify-around py-1">
          <button 
            v-for="emoji in ['❤️', '🔥', '😂', '👏', '🎉']" 
            :key="emoji"
            @click="sendReaction(emoji)"
            class="text-2xl hover:scale-125 active:scale-95 transition-transform"
          >
            {{ emoji }}
          </button>
        </div>

        <!-- Reply Input -->
        <div class="flex items-center gap-2">
          <input 
            v-model="replyText"
            @keyup.enter="sendReply"
            type="text" 
            placeholder="Send private reply..."
            class="flex-1 bg-black/40 border border-white/20 rounded-full px-4 py-2 text-xs text-white placeholder-cream-300/60 focus:outline-none focus:border-mint-400"
          />
          <button 
            @click="sendReply"
            class="w-8 h-8 rounded-full bg-mint-400 text-chocolate-950 flex items-center justify-center hover:bg-mint-300 transition-colors shrink-0"
          >
            <Send class="w-4 h-4" />
          </button>
        </div>
      </div>

    </div>
  </div>
</template>
