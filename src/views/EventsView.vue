<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useEventsStore } from '../stores/events'
import { useAuthStore } from '../stores/auth'
import { 
  Calendar, 
  MapPin, 
  PlusCircle, 
  Zap, 
  Clock, 
  Users, 
  Check, 
  HelpCircle, 
  X,
  Cake
} from 'lucide-vue-next'

const eventsStore = useEventsStore()
const auth = useAuthStore()

const showCreateModal = ref(false)
const loadError = ref<string | null>(null)
const filterType = ref<'all' | 'birthday' | 'meetup' | 'plan'>('all')

const newTitle = ref('')
const newDesc = ref('')
const newLocation = ref('')
const newAddress = ref('')
const newDate = ref('')
const newType = ref<'birthday' | 'meetup' | 'party' | 'trip' | 'plan'>('meetup')
const isSpontaneous = ref(false)

const filteredEvents = computed(() => {
  if (filterType.value === 'all') return eventsStore.events
  return eventsStore.events.filter(e => e.event_type === filterType.value)
})

onMounted(() => {
  void eventsStore.fetchEvents().catch(error => {
    loadError.value = error instanceof Error ? error.message : 'Unable to load events.'
  })
})

async function handleCreateEvent() {
  if (!newTitle.value.trim() || !newLocation.value.trim()) return

  try {
    await eventsStore.createEvent({
      title: newTitle.value.trim(),
      description: newDesc.value.trim(),
      eventType: newType.value,
      locationName: newLocation.value.trim(),
      locationAddress: newAddress.value.trim() || undefined,
      startTime: newDate.value || new Date(Date.now() + 86400000).toISOString(),
      isSpontaneousPlan: isSpontaneous.value
    })
    newTitle.value = ''
    newDesc.value = ''
    newLocation.value = ''
    newAddress.value = ''
    showCreateModal.value = false
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to create the event.'
  }
}

async function handleRsvp(eventId: string, status: 'going' | 'interested') {
  try {
    await eventsStore.setRsvp(eventId, status)
    loadError.value = null
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to save your RSVP.'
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
          <Calendar class="w-5 h-5 text-mint-400" />
          <span class="text-xs uppercase font-bold tracking-wider text-mint-400">Homies Gatherings</span>
        </div>
        <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-cream-50">
          Events & Spontaneous Plans
        </h1>
        <p class="text-xs text-cream-300/80 mt-1">
          Coordinate birthday parties, casual coffee meetups, and late-night adventures.
        </p>
      </div>

      <div class="flex items-center gap-3">
        <button 
          @click="isSpontaneous = true; newType = 'plan'; showCreateModal = true"
          class="px-4 py-2 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <Zap class="w-4 h-4 text-amber-400" />
          <span>Quick Meetup Plan</span>
        </button>

        <button 
          @click="isSpontaneous = false; newType = 'meetup'; showCreateModal = true"
          class="px-4 py-2 rounded-2xl bg-mint-500 hover:bg-mint-400 text-chocolate-950 text-xs font-bold shadow-glow-mint flex items-center gap-1.5 transition-all"
        >
          <PlusCircle class="w-4 h-4" />
          <span>Schedule Event</span>
        </button>
      </div>
    </div>

    <!-- Filter Buttons -->
    <div class="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
      <button 
        v-for="f in [
          { id: 'all', label: 'All Gatherings' },
          { id: 'birthday', label: '🎂 Birthdays' },
          { id: 'meetup', label: '🤝 Meetups' },
          { id: 'plan', label: '⚡ Spontaneous Plans' },
        ]"
        :key="f.id"
        @click="filterType = (f.id as any)"
        class="px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all"
        :class="filterType === f.id ? 'bg-mint-500 text-chocolate-950 font-bold shadow-glow-mint' : 'glass-panel text-cream-300 hover:text-white'"
      >
        {{ f.label }}
      </button>
    </div>

    <!-- Events Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div 
        v-for="evt in filteredEvents" 
        :key="evt.id"
        class="glass-panel rounded-3xl overflow-hidden border border-chocolate-800 glass-card-hover flex flex-col justify-between"
      >
        <div>
          <!-- Event Cover Image & Badge -->
          <div class="h-48 relative overflow-hidden bg-chocolate-950">
            <img :src="evt.cover_url" class="w-full h-full object-cover" />
            <div class="absolute inset-0 bg-gradient-to-t from-chocolate-950 via-chocolate-950/20 to-transparent"></div>

            <span 
              v-if="evt.is_spontaneous_plan"
              class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-500 text-chocolate-950 text-[10px] font-extrabold flex items-center gap-1 shadow-md"
            >
              <Zap class="w-3 h-3" />
              Spontaneous Plan
            </span>

            <span 
              v-else
              class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-mint-500 text-chocolate-950 text-[10px] font-extrabold flex items-center gap-1 shadow-md"
            >
              {{ evt.event_type.toUpperCase() }}
            </span>

            <!-- Start Time Card -->
            <div class="absolute bottom-3 left-4 right-4 flex items-center justify-between">
              <span class="text-xs font-bold text-cream-50 flex items-center gap-1.5 drop-shadow">
                <Clock class="w-4 h-4 text-mint-400" />
                {{ new Date(evt.start_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }}
              </span>
            </div>
          </div>

          <!-- Body details -->
          <div class="p-5 space-y-3">
            <h3 class="font-display font-bold text-base text-cream-50 leading-snug">
              {{ evt.title }}
            </h3>

            <p class="text-xs text-cream-300/80 leading-relaxed">
              {{ evt.description }}
            </p>

            <div class="flex items-center gap-2 text-xs text-cream-200">
              <MapPin class="w-4 h-4 text-amber-400 shrink-0" />
              <span class="font-semibold">{{ evt.location_name }}</span>
              <span v-if="evt.location_address" class="text-cream-400/60 truncate">({{ evt.location_address }})</span>
            </div>

            <!-- Host info -->
            <div class="flex items-center gap-2 pt-2 border-t border-chocolate-800/80 text-xs text-cream-400/80">
              <img :src="evt.creator?.avatar_url" class="w-5 h-5 rounded-full object-cover" />
              <span>Organized by <strong class="text-cream-200">{{ evt.creator?.full_name }}</strong></span>
            </div>
          </div>
        </div>

        <!-- RSVP Action Controls -->
        <div class="p-4 bg-chocolate-900/60 border-t border-chocolate-800/80 flex items-center justify-between">
          <div class="flex items-center gap-2 text-xs">
            <span class="text-mint-400 font-bold">{{ evt.going_count }} Going</span>
            <span class="text-cream-400/40">•</span>
            <span class="text-cream-300/80">{{ evt.interested_count }} Interested</span>
          </div>

          <div class="flex items-center gap-1.5">
            <button 
              @click="handleRsvp(evt.id, 'going')"
              class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1"
              :class="evt.my_status === 'going' ? 'bg-mint-500 text-chocolate-950 font-bold shadow-glow-mint' : 'bg-chocolate-800 text-cream-300 hover:text-white'"
            >
              <Check class="w-3.5 h-3.5" />
              Going
            </button>

            <button 
              @click="handleRsvp(evt.id, 'interested')"
              class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1"
              :class="evt.my_status === 'interested' ? 'bg-amber-500 text-chocolate-950 font-bold' : 'bg-chocolate-800 text-cream-300 hover:text-white'"
            >
              <HelpCircle class="w-3.5 h-3.5" />
              Interested
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Event Modal -->
    <div v-if="showCreateModal" class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="w-full max-w-lg glass-panel-glow rounded-3xl p-6 border border-chocolate-700 text-cream-100 animate-fade-scale">
        <div class="flex items-center justify-between pb-3 border-b border-chocolate-800">
          <h3 class="font-display font-bold text-base text-cream-50">
            {{ isSpontaneous ? '⚡ Create Spontaneous Meetup' : '📅 Schedule Homies Event' }}
          </h3>
          <button @click="showCreateModal = false" class="p-1 rounded-full hover:bg-chocolate-800">
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="py-4 space-y-3">
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Event Title</label>
            <input v-model="newTitle" type="text" placeholder="e.g. Sam's Rooftop Synth Night 🎛️" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-xs font-semibold text-cream-300 block mb-1">Category</label>
              <select v-model="newType" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400">
                <option value="meetup">Meetup</option>
                <option value="birthday">Birthday Celebration</option>
                <option value="party">House Party</option>
                <option value="trip">Travel / Road Trip</option>
                <option value="plan">Spontaneous Plan</option>
              </select>
            </div>
            <div>
              <label class="text-xs font-semibold text-cream-300 block mb-1">Date & Time</label>
              <input v-model="newDate" type="datetime-local" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
            </div>
          </div>

          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Location Name</label>
            <input v-model="newLocation" type="text" placeholder="e.g. The Velvet Bean Café, Kyle's Backyard" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>

          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Address / Landmark (Optional)</label>
            <input v-model="newAddress" type="text" placeholder="e.g. Downtown 4th Lane" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>

          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Description & Details</label>
            <textarea v-model="newDesc" rows="3" placeholder="What's the plan? Food, activities, music, what to bring..." class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400 resize-none"></textarea>
          </div>

          <div class="p-2.5 rounded-xl bg-chocolate-900/60 border border-chocolate-800 text-[11px] text-cream-300/80">
            🔒 <strong>Privacy Assurance:</strong> Continuous live background location is NEVER tracked. Only meeting spots you explicitly write above are visible to our circle.
          </div>
        </div>

        <div class="pt-3 border-t border-chocolate-800 flex justify-end gap-2">
          <button @click="showCreateModal = false" class="px-4 py-2 rounded-xl text-xs text-cream-300">Cancel</button>
          <button @click="handleCreateEvent" :disabled="!newTitle.trim() || !newLocation.trim()" class="px-5 py-2 rounded-xl bg-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint disabled:opacity-50">Publish Gathering</button>
        </div>
      </div>
    </div>

  </div>
</template>
