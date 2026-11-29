<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { Comment, Post } from '../types'
import { useFeedStore } from '../stores/feed'
import { useAuthStore } from '../stores/auth'
import { 
  Heart, 
  MessageCircle, 
  Bookmark, 
  Share2, 
  MapPin, 
  MoreHorizontal, 
  Trash2, 
  Flag,
  Pin,
  Send,
  ShieldCheck
} from 'lucide-vue-next'
import confetti from 'canvas-confetti'

const props = defineProps<{
  post: Post
}>()

const feedStore = useFeedStore()
const auth = useAuthStore()

const showComments = ref(false)
const showMenu = ref(false)
const newCommentText = ref('')
const localComments = ref<Comment[]>([])
const actionError = ref<string | null>(null)

onMounted(() => {
  void feedStore.fetchComments(props.post.id).then(comments => {
    localComments.value = comments
  }).catch(error => {
    actionError.value = error instanceof Error ? error.message : 'Unable to load comments.'
  })
})

async function handleLike() {
  try {
    await feedStore.toggleLike(props.post.id)
    if (props.post.has_liked) {
      confetti({
        particleCount: 20,
        spread: 50,
        origin: { y: 0.7 }
      })
    }
    actionError.value = null
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : 'Unable to update the like.'
  }
}

async function handleAddComment() {
  if (!newCommentText.value.trim() || !auth.profile) return
  try {
    const comment = await feedStore.addComment(props.post.id, newCommentText.value.trim())
    localComments.value.push(comment)
    newCommentText.value = ''
    actionError.value = null
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : 'Unable to add the comment.'
  }
}

async function handleDelete() {
  if (confirm('Are you sure you want to delete this post?')) {
    try {
      await feedStore.deletePost(props.post.id)
      actionError.value = null
    } catch (error) {
      actionError.value = error instanceof Error ? error.message : 'Unable to delete the post.'
    }
  }
  showMenu.value = false
}

async function handleBookmark() {
  try {
    await feedStore.toggleBookmark(props.post.id)
    actionError.value = null
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : 'Unable to update the bookmark.'
  }
}

function handleShare() {
  navigator.clipboard?.writeText(window.location.origin + '/#post-' + props.post.id)
  alert('Link to post copied to clipboard!')
  showMenu.value = false
}

function handleReport() {
  alert('Report submitted to Super Admin Vipul for moderation.')
  showMenu.value = false
}
</script>

<template>
  <article class="glass-panel rounded-3xl p-5 border border-chocolate-800/80 mb-6 glass-card-hover text-cream-100">
    <p v-if="actionError" class="mb-3 text-xs text-rose-300">{{ actionError }}</p>
    
    <!-- Pinned Tag if any -->
    <div v-if="post.is_pinned" class="flex items-center gap-1.5 text-mint-400 text-xs font-semibold mb-3 px-1">
      <Pin class="w-3.5 h-3.5 fill-current" />
      <span>Pinned Announcement by Vipul</span>
    </div>

    <!-- Header: Author Details & Context Menu -->
    <div class="flex items-center justify-between mb-4">
      <router-link :to="'/profile/' + post.author?.username" class="flex items-center gap-3 group">
        <div class="relative">
          <img 
            :src="post.author?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'" 
            class="w-11 h-11 rounded-full object-cover ring-2 ring-chocolate-700 group-hover:ring-mint-400 transition-all"
          />
          <span 
            v-if="post.author?.is_online" 
            class="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-mint-400 ring-2 ring-chocolate-950"
          />
        </div>

        <div>
          <div class="flex items-center gap-1.5">
            <h4 class="font-display font-bold text-sm text-cream-50 group-hover:text-mint-300 transition-colors">
              {{ post.author?.full_name }}
            </h4>
            <span 
              v-if="post.author?.role === 'super_admin'"
              class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-0.5"
            >
              <ShieldCheck class="w-3 h-3" />
              Founder
            </span>
          </div>

          <div class="flex items-center gap-2 text-xs text-cream-400/70">
            <span>@{{ post.author?.username }}</span>
            <span>•</span>
            <span v-if="post.location_tag" class="flex items-center gap-0.5 text-cream-300">
              <MapPin class="w-3 h-3 text-mint-400" />
              {{ post.location_tag }}
            </span>
          </div>
        </div>
      </router-link>

      <!-- Context Dropdown Menu -->
      <div class="relative">
        <button 
          @click="showMenu = !showMenu"
          class="p-2 rounded-xl text-cream-300 hover:text-white hover:bg-chocolate-800/60"
        >
          <MoreHorizontal class="w-5 h-5" />
        </button>

        <div 
          v-if="showMenu"
          class="absolute right-0 mt-1 w-44 glass-panel-glow rounded-2xl shadow-xl p-1.5 border border-chocolate-700 z-30 space-y-1 text-xs"
        >
          <button 
            @click="handleShare"
            class="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-cream-200 hover:bg-chocolate-800"
          >
            <Share2 class="w-4 h-4 text-mint-400" />
            Share Link
          </button>

          <button 
            v-if="post.author_id === auth.profile?.id || auth.isStaff"
            @click="handleDelete"
            class="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-300 hover:bg-rose-950/40"
          >
            <Trash2 class="w-4 h-4 text-rose-400" />
            Delete Post
          </button>

          <button 
            @click="handleReport"
            class="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-cream-400 hover:bg-chocolate-800"
          >
            <Flag class="w-4 h-4 text-amber-400" />
            Report Content
          </button>
        </div>
      </div>
    </div>

    <!-- Post Content Body -->
    <p class="text-sm text-cream-100 font-normal leading-relaxed whitespace-pre-line mb-4 px-1">
      {{ post.content }}
    </p>

    <!-- Attached Media -->
    <div 
      v-if="post.media_urls && post.media_urls.length > 0" 
      class="rounded-2xl overflow-hidden border border-chocolate-800/80 mb-4 bg-chocolate-950 max-h-[500px]"
    >
      <img 
        :src="post.media_urls[0]" 
        class="w-full h-full object-cover hover:scale-[1.01] transition-transform duration-300" 
      />
    </div>

    <!-- Action Bar: Like, Comment, Save, Share -->
    <div class="flex items-center justify-between pt-3 border-t border-chocolate-800/60 px-1 text-xs text-cream-300">
      
      <!-- Like Button -->
      <button 
        @click="handleLike"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-chocolate-800/60 transition-colors"
        :class="post.has_liked ? 'text-rose-400 font-bold' : 'text-cream-300'"
      >
        <Heart 
          class="w-5 h-5 transition-transform active:scale-125" 
          :class="post.has_liked ? 'fill-current text-rose-500 stroke-rose-500' : ''" 
        />
        <span>{{ post.likes_count }}</span>
      </button>

      <!-- Comments Toggle Button -->
      <button 
        @click="showComments = !showComments"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-chocolate-800/60 transition-colors"
      >
        <MessageCircle class="w-5 h-5" />
        <span>{{ post.comments_count }}</span>
      </button>

      <!-- Save / Bookmark Button -->
      <button 
        @click="handleBookmark"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-chocolate-800/60 transition-colors"
        :class="post.is_saved ? 'text-mint-400 font-bold' : 'text-cream-300'"
      >
        <Bookmark 
          class="w-5 h-5" 
          :class="post.is_saved ? 'fill-current text-mint-400' : ''" 
        />
        <span>Save</span>
      </button>

      <!-- Share Button -->
      <button 
        @click="handleShare"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-chocolate-800/60 transition-colors"
      >
        <Share2 class="w-5 h-5" />
      </button>

    </div>

    <!-- Comments Expandable Tray -->
    <div v-if="showComments" class="mt-4 pt-4 border-t border-chocolate-800/80 space-y-3 animate-fade-scale">
      
      <!-- Existing Comments -->
      <div v-for="c in localComments" :key="c.id" class="flex items-start gap-2.5 text-xs">
        <img :src="c.author?.avatar_url" class="w-7 h-7 rounded-full object-cover shrink-0" />
        <div class="flex-1 bg-chocolate-900/60 rounded-2xl p-2.5 border border-chocolate-800">
          <div class="flex items-center justify-between mb-1">
            <span class="font-bold text-cream-50">{{ c.author?.full_name || 'Former member' }}</span>
            <span class="text-[10px] text-cream-400/60">{{ new Date(c.created_at).toLocaleString() }}</span>
          </div>
          <p class="text-cream-200">{{ c.content }}</p>
        </div>
      </div>

      <!-- Add New Comment Input -->
      <div class="flex items-center gap-2 pt-2">
        <img 
          :src="auth.profile?.avatar_url" 
          class="w-7 h-7 rounded-full object-cover shrink-0" 
        />
        <div class="flex-1 relative">
          <input 
            v-model="newCommentText"
            @keyup.enter="handleAddComment"
            type="text" 
            placeholder="Write a sweet reply..."
            class="w-full bg-chocolate-900/80 border border-chocolate-700/80 rounded-full px-4 py-2 pr-10 text-xs text-cream-100 placeholder-cream-400/50 focus:outline-none focus:border-mint-400"
          />
          <button 
            @click="handleAddComment"
            class="absolute right-1.5 top-1.5 p-1 rounded-full text-mint-400 hover:bg-chocolate-800"
          >
            <Send class="w-4 h-4" />
          </button>
        </div>
      </div>

    </div>

  </article>
</template>
