<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useMemoriesStore } from '../stores/memories'
import { useAuthStore } from '../stores/auth'
import { 
  Image as ImageIcon, 
  FolderPlus, 
  UploadCloud, 
  Download, 
  Calendar, 
  Heart,
  X
} from 'lucide-vue-next'

const memoriesStore = useMemoriesStore()
const auth = useAuthStore()

const showCreateAlbumModal = ref(false)
const showUploadMemoryModal = ref(false)
const loadError = ref<string | null>(null)
const albumTitle = ref('')
const albumDesc = ref('')
const albumCover = ref('')

const memoryUrl = ref('')
const memoryCaption = ref('')
const selectedAlbumId = ref(memoriesStore.albums[0]?.id || '')

const activeFilterAlbum = ref<string>('all')

const filteredMemories = computed(() => {
  if (activeFilterAlbum.value === 'all') return memoriesStore.memories
  return memoriesStore.memories.filter(m => m.album_id === activeFilterAlbum.value)
})

onMounted(async () => {
  try {
    await memoriesStore.fetchMemories()
    selectedAlbumId.value = memoriesStore.albums[0]?.id || ''
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to load memories.'
  }
})

async function handleCreateAlbum() {
  if (!albumTitle.value.trim()) return
  try {
    await memoriesStore.createAlbum(albumTitle.value.trim(), albumDesc.value.trim(), albumCover.value.trim() || undefined)
    albumTitle.value = ''
    albumDesc.value = ''
    albumCover.value = ''
    showCreateAlbumModal.value = false
    loadError.value = null
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to create the album.'
  }
}

async function handleUploadMemory() {
  if (!memoryUrl.value.trim()) return
  try {
    await memoriesStore.addMemory(memoryUrl.value.trim(), memoryCaption.value.trim(), selectedAlbumId.value || undefined)
    memoryUrl.value = ''
    memoryCaption.value = ''
    showUploadMemoryModal.value = false
    loadError.value = null
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to add the memory.'
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <p v-if="loadError" class="mb-4 text-xs text-rose-300">{{ loadError }}</p>
    
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <ImageIcon class="w-5 h-5 text-mint-400" />
          <span class="text-xs uppercase font-bold tracking-wider text-mint-400">Shared Gallery</span>
        </div>
        <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-cream-50">
          Our Memories & Albums
        </h1>
        <p class="text-xs text-cream-300/80 mt-1">
          High-resolution vaults of road trips, birthday parties, and late-night laughter.
        </p>
      </div>

      <div class="flex items-center gap-3">
        <button 
          @click="showCreateAlbumModal = true"
          class="px-4 py-2 rounded-2xl glass-panel border border-chocolate-700 hover:border-mint-500/50 text-xs font-semibold text-cream-100 flex items-center gap-1.5 transition-colors"
        >
          <FolderPlus class="w-4 h-4 text-mint-400" />
          <span>New Album</span>
        </button>

        <button 
          @click="showUploadMemoryModal = true"
          class="px-4 py-2 rounded-2xl bg-mint-500 hover:bg-mint-400 text-chocolate-950 text-xs font-bold shadow-glow-mint flex items-center gap-1.5 transition-all"
        >
          <UploadCloud class="w-4 h-4" />
          <span>Upload Memory</span>
        </button>
      </div>
    </div>

    <!-- Album Highlights Slider -->
    <div class="mb-10">
      <h3 class="font-display font-bold text-sm text-cream-200 mb-4 px-1">Featured Memory Albums</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        <div 
          v-for="album in memoriesStore.albums" 
          :key="album.id"
          @click="activeFilterAlbum = activeFilterAlbum === album.id ? 'all' : album.id"
          class="glass-panel rounded-3xl overflow-hidden border border-chocolate-800 cursor-pointer group glass-card-hover"
          :class="activeFilterAlbum === album.id ? 'ring-2 ring-mint-400' : ''"
        >
          <div class="h-44 relative overflow-hidden bg-chocolate-950">
            <img 
              :src="album.cover_url" 
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
            />
            <div class="absolute inset-0 bg-gradient-to-t from-chocolate-950 via-transparent to-transparent"></div>
            <span class="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-[10px] font-bold text-mint-400">
              {{ album.memories_count }} Photos
            </span>
          </div>

          <div class="p-4">
            <h4 class="font-display font-bold text-sm text-cream-50 group-hover:text-mint-300 transition-colors">
              {{ album.title }}
            </h4>
            <p class="text-xs text-cream-300/70 mt-1 line-clamp-2">
              {{ album.description }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Memories Photo Grid -->
    <div>
      <div class="flex items-center justify-between mb-4 px-1">
        <h3 class="font-display font-bold text-sm text-cream-200">
          Photo Timeline
        </h3>
        <button 
          v-if="activeFilterAlbum !== 'all'"
          @click="activeFilterAlbum = 'all'"
          class="text-xs text-mint-400 hover:underline"
        >
          Clear Album Filter
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        <div 
          v-for="mem in filteredMemories" 
          :key="mem.id"
          class="group relative rounded-3xl overflow-hidden glass-panel border border-chocolate-800 shadow-lg"
        >
          <img 
            :src="mem.media_url" 
            class="w-full h-72 object-cover group-hover:scale-105 transition-transform duration-500" 
          />
          <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-between">
            <div class="flex justify-end">
              <a 
                :href="mem.media_url" 
                target="_blank" 
                download 
                class="p-2 rounded-xl bg-black/50 text-white hover:bg-black/80 transition-colors"
                title="Download Photo"
              >
                <Download class="w-4 h-4" />
              </a>
            </div>

            <div>
              <p class="text-xs text-white font-medium drop-shadow">{{ mem.caption }}</p>
              <div class="flex items-center justify-between mt-2 text-[10px] text-cream-300/80">
                <span>By {{ mem.author?.full_name }}</span>
                <span>{{ mem.memory_date }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <!-- Create Album Modal -->
    <div v-if="showCreateAlbumModal" class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="w-full max-w-md glass-panel-glow rounded-3xl p-6 border border-chocolate-700 text-cream-100">
        <div class="flex items-center justify-between pb-3 border-b border-chocolate-800">
          <h3 class="font-display font-bold text-base text-cream-50">Create New Memory Album</h3>
          <button @click="showCreateAlbumModal = false" class="p-1 rounded-full hover:bg-chocolate-800">
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="py-4 space-y-3">
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Album Title</label>
            <input v-model="albumTitle" type="text" placeholder="e.g. Goa Trip 2026, Birthday Shenanigans" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Description</label>
            <textarea v-model="albumDesc" rows="2" placeholder="Write a short summary of this album..." class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400 resize-none"></textarea>
          </div>
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Cover Image URL</label>
            <input v-model="albumCover" type="url" placeholder="https://..." class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>
        </div>

        <div class="pt-3 border-t border-chocolate-800 flex justify-end gap-2">
          <button @click="showCreateAlbumModal = false" class="px-4 py-2 rounded-xl text-xs text-cream-300">Cancel</button>
          <button @click="handleCreateAlbum" :disabled="!albumTitle.trim()" class="px-5 py-2 rounded-xl bg-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint disabled:opacity-50">Create Album</button>
        </div>
      </div>
    </div>

    <!-- Upload Memory Modal -->
    <div v-if="showUploadMemoryModal" class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="w-full max-w-md glass-panel-glow rounded-3xl p-6 border border-chocolate-700 text-cream-100">
        <div class="flex items-center justify-between pb-3 border-b border-chocolate-800">
          <h3 class="font-display font-bold text-base text-cream-50">Upload Memory Photo</h3>
          <button @click="showUploadMemoryModal = false" class="p-1 rounded-full hover:bg-chocolate-800">
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="py-4 space-y-3">
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Photo Image URL</label>
            <input v-model="memoryUrl" type="url" placeholder="https://images.unsplash.com/..." class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Caption / Story Behind Photo</label>
            <input v-model="memoryCaption" type="text" placeholder="What made this moment unforgettable?" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Assign to Album</label>
            <select v-model="selectedAlbumId" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400">
              <option v-for="a in memoriesStore.albums" :key="a.id" :value="a.id">{{ a.title }}</option>
            </select>
          </div>
        </div>

        <div class="pt-3 border-t border-chocolate-800 flex justify-end gap-2">
          <button @click="showUploadMemoryModal = false" class="px-4 py-2 rounded-xl text-xs text-cream-300">Cancel</button>
          <button @click="handleUploadMemory" :disabled="!memoryUrl.trim()" class="px-5 py-2 rounded-xl bg-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint disabled:opacity-50">Upload to Circle</button>
        </div>
      </div>
    </div>

  </div>
</template>
