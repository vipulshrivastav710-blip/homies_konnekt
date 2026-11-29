<script setup lang="ts">
import { ref } from 'vue'
import { useFeedStore } from '../stores/feed'
import { useAuthStore } from '../stores/auth'
import { X, Image, MapPin, Lock, Users, Sparkles, Loader2 } from 'lucide-vue-next'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const feedStore = useFeedStore()
const auth = useAuthStore()

const content = ref('')
const mediaUrl = ref('')
const locationTag = ref('')
const visibility = ref<'circle' | 'public' | 'private'>('circle')
const showImageInput = ref(false)
const errorMessage = ref<string | null>(null)

async function submitPost() {
  if (!content.value.trim() && !mediaUrl.value.trim()) return

  try {
    await feedStore.createPost({
      content: content.value.trim(),
      mediaUrls: mediaUrl.value.trim() ? [mediaUrl.value.trim()] : [],
      mediaType: mediaUrl.value.trim() ? 'image' : 'text',
      visibility: visibility.value,
      locationTag: locationTag.value.trim() || undefined
    })
    emit('close')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Unable to publish the post.'
  }
}
</script>

<template>
  <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="w-full max-w-lg glass-panel-glow rounded-3xl p-6 border border-chocolate-700 shadow-2xl relative text-cream-100 animate-fade-scale">
      
      <!-- Header -->
      <div class="flex items-center justify-between pb-4 border-b border-chocolate-800">
        <div class="flex items-center gap-2">
          <Sparkles class="w-5 h-5 text-mint-400" />
          <h3 class="font-display font-bold text-lg text-cream-50">Create Circle Post</h3>
        </div>
        <button 
          @click="$emit('close')"
          class="p-1.5 rounded-full hover:bg-chocolate-800 text-cream-300 hover:text-white"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <p v-if="errorMessage" class="mt-3 text-xs text-rose-300">{{ errorMessage }}</p>

      <!-- User Info & Audience Selector -->
      <div class="flex items-center gap-3 my-4">
        <img 
          :src="auth.profile?.avatar_url" 
          class="w-11 h-11 rounded-full object-cover border border-mint-400" 
        />
        <div>
          <h4 class="font-display font-semibold text-sm text-cream-50">{{ auth.profile?.full_name }}</h4>
          <div class="flex items-center gap-2 mt-0.5">
            <select 
              v-model="visibility"
              class="bg-chocolate-900 border border-chocolate-700 text-[11px] font-medium text-mint-400 rounded-lg px-2 py-0.5 focus:outline-none focus:border-mint-400"
            >
              <option value="circle">🔒 Homies Circle</option>
              <option value="public">🌐 Public</option>
              <option value="private">🗝️ Only Me</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Text Area -->
      <textarea 
        v-model="content"
        rows="4"
        placeholder="What's happening in our circle? Share memories, plans, thoughts..."
        class="w-full bg-chocolate-900/60 border border-chocolate-800 rounded-2xl p-4 text-sm text-cream-50 placeholder-cream-400/50 focus:outline-none focus:border-mint-500/60 resize-none mb-3"
      ></textarea>

      <!-- Optional Image URL Input -->
      <div v-if="showImageInput" class="mb-3 space-y-2">
        <label class="text-xs text-cream-300 font-medium">Attach Image URL</label>
        <input 
          v-model="mediaUrl"
          type="url"
          placeholder="https://images.unsplash.com/..."
          class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400"
        />
        <div v-if="mediaUrl" class="w-full h-36 rounded-xl overflow-hidden border border-chocolate-700 mt-2">
          <img :src="mediaUrl" class="w-full h-full object-cover" />
        </div>
      </div>

      <!-- Location Tag Input -->
      <div class="flex items-center gap-2 mb-4 bg-chocolate-900/40 p-2 rounded-xl border border-chocolate-800/80">
        <MapPin class="w-4 h-4 text-amber-400 shrink-0" />
        <input 
          v-model="locationTag"
          type="text"
          placeholder="Add location tag (e.g. Skyline Rooftop, Kyle's Lounge)"
          class="w-full bg-transparent text-xs text-cream-100 placeholder-cream-400/50 focus:outline-none"
        />
      </div>

      <!-- Action Footer -->
      <div class="flex items-center justify-between pt-3 border-t border-chocolate-800">
        <div class="flex items-center gap-2">
          <button 
            type="button"
            @click="showImageInput = !showImageInput"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-chocolate-800/60 hover:bg-chocolate-800 text-xs text-cream-200 transition-colors"
          >
            <Image class="w-4 h-4 text-mint-400" />
            <span>Photo</span>
          </button>
        </div>

        <button 
          @click="submitPost"
          :disabled="feedStore.isSubmitting || (!content.trim() && !mediaUrl.trim())"
          class="px-5 py-2 rounded-xl bg-gradient-to-r from-mint-500 to-mint-600 hover:from-mint-400 hover:to-mint-500 text-chocolate-950 font-bold text-xs tracking-wide shadow-glow-mint transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          <Loader2 v-if="feedStore.isSubmitting" class="w-4 h-4 animate-spin" />
          <span>Publish Post</span>
        </button>
      </div>

    </div>
  </div>
</template>
