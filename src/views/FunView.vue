<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useFunStore } from '../stores/fun'
import { SEED_PROFILES } from '../lib/mockData'
import { isSupabaseConfigured } from '../lib/supabase'
import { 
  Flame, 
  BarChart3, 
  Trophy, 
  Cake, 
  Megaphone, 
  Plus, 
  Check, 
  Sparkles,
  X
} from 'lucide-vue-next'
import confetti from 'canvas-confetti'

const funStore = useFunStore()
const showDemoLeaderboard = import.meta.env.DEV && !isSupabaseConfigured

const showCreatePollModal = ref(false)
const loadError = ref<string | null>(null)
const newPollQuestion = ref('')
const newPollOptions = ref(['', ''])

onMounted(() => {
  void funStore.fetchFunData().catch(error => {
    loadError.value = error instanceof Error ? error.message : 'Unable to load the Fun Zone.'
  })
})

function addPollOption() {
  newPollOptions.value.push('')
}

async function handleCreatePoll() {
  if (!newPollQuestion.value.trim()) return
  try {
    await funStore.createPoll(newPollQuestion.value.trim(), newPollOptions.value)
    newPollQuestion.value = ''
    newPollOptions.value = ['', '']
    showCreatePollModal.value = false
    confetti({ particleCount: 30, spread: 70 })
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to create the poll.'
  }
}

async function handleVote(pollId: string, optId: string) {
  try {
    await funStore.votePoll(pollId, optId)
    loadError.value = null
    confetti({ particleCount: 20, spread: 50 })
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to save your vote.'
  }
}

async function handleJoinChallenge(chalId: string) {
  try {
    await funStore.joinChallenge(chalId)
    loadError.value = null
    confetti({ particleCount: 40, spread: 60 })
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to join the challenge.'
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
          <Flame class="w-5 h-5 text-amber-400" />
          <span class="text-xs uppercase font-bold tracking-wider text-amber-400">Homies Playground</span>
        </div>
        <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-cream-50">
          Polls, Challenges & Fun Zone
        </h1>
        <p class="text-xs text-cream-300/80 mt-1">
          Make decisions together, compete in friend challenges, and celebrate birthdays.
        </p>
      </div>

      <button 
        @click="showCreatePollModal = true"
        class="px-4 py-2 rounded-2xl bg-mint-500 hover:bg-mint-400 text-chocolate-950 text-xs font-bold shadow-glow-mint flex items-center gap-1.5 transition-all self-start sm:self-auto"
      >
        <Plus class="w-4 h-4" />
        <span>Create Community Poll</span>
      </button>
    </div>

    <!-- Pinned Announcements Banner -->
    <div v-if="funStore.announcements.length > 0" class="mb-8 space-y-3">
      <div 
        v-for="ann in funStore.announcements" 
        :key="ann.id"
        class="p-4 rounded-3xl bg-gradient-to-r from-chocolate-900 via-chocolate-850 to-chocolate-900 border border-amber-500/30 flex items-start gap-3.5 shadow-lg"
      >
        <div class="p-2 rounded-xl bg-amber-500/15 text-amber-400 shrink-0">
          <Megaphone class="w-5 h-5" />
        </div>
        <div class="flex-1">
          <div class="flex items-center gap-2">
            <h4 class="font-display font-bold text-sm text-cream-50">{{ ann.title }}</h4>
            <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">Official Pinned</span>
          </div>
          <p class="text-xs text-cream-200 mt-1 leading-relaxed">{{ ann.content }}</p>
        </div>
      </div>
    </div>

    <!-- Main Grid: Polls & Challenges -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      <!-- Left Column: Polls (7 cols) -->
      <div class="lg:col-span-7 space-y-6">
        <h3 class="font-display font-bold text-base text-cream-100 flex items-center gap-2">
          <BarChart3 class="w-5 h-5 text-mint-400" />
          Active Circle Polls
        </h3>

        <div 
          v-for="poll in funStore.polls" 
          :key="poll.id"
          class="glass-panel rounded-3xl p-6 border border-chocolate-800 space-y-4"
        >
          <div class="flex items-start justify-between gap-3">
            <h4 class="font-display font-bold text-sm sm:text-base text-cream-50 leading-snug">
              {{ poll.question }}
            </h4>
            <span class="text-[10px] text-mint-400 font-bold px-2 py-0.5 rounded-full bg-mint-500/10 border border-mint-500/20 shrink-0">
              {{ poll.total_votes }} Votes
            </span>
          </div>

          <!-- Options voting list -->
          <div class="space-y-2.5">
            <div 
              v-for="opt in poll.options" 
              :key="opt.id"
              @click="handleVote(poll.id, opt.id)"
              class="relative rounded-2xl p-3.5 border cursor-pointer transition-all overflow-hidden"
              :class="poll.user_voted_option_id === opt.id 
                ? 'border-mint-400 bg-mint-950/30' 
                : 'border-chocolate-800 bg-chocolate-900/60 hover:border-chocolate-700'"
            >
              <!-- Percentage fill bar -->
              <div 
                class="absolute left-0 top-0 bottom-0 bg-mint-500/15 transition-all duration-500 ease-out"
                :style="{ width: (poll.total_votes > 0 ? (opt.votes_count / poll.total_votes) * 100 : 0) + '%' }"
              />

              <div class="relative z-10 flex items-center justify-between text-xs">
                <span class="font-semibold text-cream-100 flex items-center gap-2">
                  <span 
                    v-if="poll.user_voted_option_id === opt.id"
                    class="w-4 h-4 rounded-full bg-mint-400 text-chocolate-950 flex items-center justify-center text-[10px] font-bold"
                  >
                    ✓
                  </span>
                  {{ opt.option_text }}
                </span>
                <span class="font-bold text-mint-400">
                  {{ poll.total_votes > 0 ? Math.round((opt.votes_count / poll.total_votes) * 100) : 0 }}%
                  ({{ opt.votes_count }})
                </span>
              </div>
            </div>
          </div>

          <!-- Creator Footer -->
          <div class="text-[11px] text-cream-400/70 pt-2 border-t border-chocolate-800/80 flex items-center justify-between">
            <span>Started by {{ poll.creator?.full_name || 'Vipul' }}</span>
            <span class="text-mint-400">Live results</span>
          </div>
        </div>
      </div>

      <!-- Right Column: Challenges & Leaderboard (5 cols) -->
      <div class="lg:col-span-5 space-y-6">
        
        <!-- Daily Challenges Card -->
        <div class="glass-panel-glow rounded-3xl p-6 border border-chocolate-700/80 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="font-display font-bold text-base text-cream-50 flex items-center gap-2">
              <Trophy class="w-5 h-5 text-amber-400" />
              Community Challenge
            </h3>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
              Active Now
            </span>
          </div>

          <div v-for="chal in funStore.challenges" :key="chal.id" class="p-4 rounded-2xl bg-chocolate-900/80 border border-chocolate-800 space-y-3">
            <h4 class="font-display font-bold text-sm text-cream-50">{{ chal.title }}</h4>
            <p class="text-xs text-cream-300/80 leading-relaxed">{{ chal.description }}</p>

            <div class="flex items-center justify-between pt-2">
              <span class="text-xs font-bold text-amber-400">+{{ chal.reward_points }} Friendship XP</span>

              <button 
                @click="handleJoinChallenge(chal.id)"
                class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all"
                :class="chal.my_submission ? 'bg-mint-500/20 text-mint-400 border border-mint-500/40' : 'bg-amber-500 text-chocolate-950 hover:bg-amber-400'"
              >
                {{ chal.my_submission ? 'Joined & Logged ✓' : 'Accept Challenge' }}
              </button>
            </div>
          </div>
        </div>

        <!-- Homies Friendship Leaderboard -->
        <div v-if="showDemoLeaderboard" class="glass-panel rounded-3xl p-6 border border-chocolate-800 space-y-4">
          <h3 class="font-display font-bold text-base text-cream-50 flex items-center gap-2">
            <Sparkles class="w-5 h-5 text-mint-400" />
            Friendship Leaderboard
          </h3>

          <div class="space-y-2.5">
            <div 
              v-for="(p, idx) in SEED_PROFILES.slice(0, 5)" 
              :key="p.id"
              class="flex items-center justify-between p-2.5 rounded-2xl bg-chocolate-900/50 border border-chocolate-800/80 text-xs"
            >
              <div class="flex items-center gap-2.5">
                <span class="w-5 font-bold text-center" :class="idx === 0 ? 'text-amber-400' : 'text-cream-400'">
                  #{{ idx + 1 }}
                </span>
                <img :src="p.avatar_url" class="w-8 h-8 rounded-full object-cover" />
                <div>
                  <p class="font-semibold text-cream-50 leading-tight">{{ p.full_name }}</p>
                  <span class="text-[10px] text-cream-400/60">@{{ p.username }}</span>
                </div>
              </div>

              <span class="font-bold text-mint-400 text-xs">
                {{ 500 - (idx * 65) }} XP
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>

    <!-- Create Poll Modal -->
    <div v-if="showCreatePollModal" class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="w-full max-w-md glass-panel-glow rounded-3xl p-6 border border-chocolate-700 text-cream-100 animate-fade-scale">
        <div class="flex items-center justify-between pb-3 border-b border-chocolate-800">
          <h3 class="font-display font-bold text-base text-cream-50">Create Circle Poll</h3>
          <button @click="showCreatePollModal = false" class="p-1 rounded-full hover:bg-chocolate-800">
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="py-4 space-y-3">
          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Question</label>
            <input v-model="newPollQuestion" type="text" placeholder="e.g. Which movie for Friday night? 🎬" class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </div>

          <div>
            <label class="text-xs font-semibold text-cream-300 block mb-1">Voting Options</label>
            <div class="space-y-2">
              <input 
                v-for="(opt, idx) in newPollOptions" 
                :key="idx"
                v-model="newPollOptions[idx]"
                type="text" 
                :placeholder="'Option ' + (idx + 1)"
                class="w-full bg-chocolate-900 border border-chocolate-700 rounded-xl px-3 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400"
              />
            </div>
            <button 
              type="button"
              @click="addPollOption"
              class="mt-2 text-xs text-mint-400 hover:underline flex items-center gap-1"
            >
              <Plus class="w-3.5 h-3.5" />
              Add another option
            </button>
          </div>
        </div>

        <div class="pt-3 border-t border-chocolate-800 flex justify-end gap-2">
          <button @click="showCreatePollModal = false" class="px-4 py-2 rounded-xl text-xs text-cream-300">Cancel</button>
          <button @click="handleCreatePoll" :disabled="!newPollQuestion.trim()" class="px-5 py-2 rounded-xl bg-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint disabled:opacity-50">Publish Poll</button>
        </div>
      </div>
    </div>

  </div>
</template>
