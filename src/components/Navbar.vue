<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useNotificationStore } from '../stores/notifications'
import { SEED_PROFILES } from '../lib/mockData'
import BrandLogo from './BrandLogo.vue'
import { 
  Bell, 
  MessageSquare, 
  ShieldAlert, 
  LogOut, 
  User, 
  CheckCircle,
  Menu,
  X,
  Sparkles,
  Flame,
  Calendar,
  Image as ImageIcon
} from 'lucide-vue-next'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const notifStore = useNotificationStore()

const showUserMenu = ref(false)
const showNotifMenu = ref(false)
const showMobileMenu = ref(false)
const notificationError = ref<string | null>(null)

onMounted(async () => {
  try {
    await notifStore.fetchNotifications()
    notifStore.subscribe()
  } catch (error) {
    notificationError.value = error instanceof Error ? error.message : 'Unable to load notifications.'
  }
})

onUnmounted(() => {
  notifStore.unsubscribe()
})

function handleLogout() {
  auth.logout()
  router.push('/login')
}

function selectPersona(p: any) {
  auth.switchProfile(p)
  showUserMenu.value = false
}

async function markAllNotificationsAsRead() {
  try {
    await notifStore.markAllAsRead()
    notificationError.value = null
  } catch (error) {
    notificationError.value = error instanceof Error ? error.message : 'Unable to update notifications.'
  }
}

async function markNotificationAsRead(id: string) {
  try {
    await notifStore.markAsRead(id)
    notificationError.value = null
  } catch (error) {
    notificationError.value = error instanceof Error ? error.message : 'Unable to update this notification.'
  }
}
</script>

<template>
  <header class="sticky top-0 z-40 w-full glass-panel border-b border-chocolate-800/80 bg-chocolate-950/80">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
      
      <!-- Brand Logo -->
      <router-link to="/" class="hover:opacity-90 transition-opacity">
        <BrandLogo :size="'md'" :show-tagline="true" />
      </router-link>

      <!-- Desktop Navigation Links -->
      <nav class="hidden md:flex items-center gap-1 bg-chocolate-900/60 p-1 rounded-2xl border border-chocolate-800/50">
        <router-link 
          to="/" 
          class="px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all"
          :class="route.name === 'feed' ? 'bg-mint-500/15 text-mint-400 font-semibold shadow-sm' : 'text-cream-300 hover:text-cream-100 hover:bg-chocolate-800/50'"
        >
          Feed
        </router-link>

        <router-link 
          to="/moments" 
          class="px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5"
          :class="route.name === 'moments' ? 'bg-mint-500/15 text-mint-400 font-semibold shadow-sm' : 'text-cream-300 hover:text-cream-100 hover:bg-chocolate-800/50'"
        >
          <Sparkles class="w-3.5 h-3.5 text-mint-400" />
          Moments
        </router-link>

        <router-link 
          to="/chat" 
          class="px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5"
          :class="route.name === 'chat' ? 'bg-mint-500/15 text-mint-400 font-semibold shadow-sm' : 'text-cream-300 hover:text-cream-100 hover:bg-chocolate-800/50'"
        >
          <MessageSquare class="w-3.5 h-3.5 text-mint-400" />
          Chat
        </router-link>

        <router-link 
          to="/memories" 
          class="px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5"
          :class="route.name === 'memories' ? 'bg-mint-500/15 text-mint-400 font-semibold shadow-sm' : 'text-cream-300 hover:text-cream-100 hover:bg-chocolate-800/50'"
        >
          <ImageIcon class="w-3.5 h-3.5 text-mint-400" />
          Memories
        </router-link>

        <router-link 
          to="/events" 
          class="px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5"
          :class="route.name === 'events' ? 'bg-mint-500/15 text-mint-400 font-semibold shadow-sm' : 'text-cream-300 hover:text-cream-100 hover:bg-chocolate-800/50'"
        >
          <Calendar class="w-3.5 h-3.5 text-mint-400" />
          Events
        </router-link>

        <router-link 
          to="/fun" 
          class="px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5"
          :class="route.name === 'fun' ? 'bg-mint-500/15 text-mint-400 font-semibold shadow-sm' : 'text-cream-300 hover:text-cream-100 hover:bg-chocolate-800/50'"
        >
          <Flame class="w-3.5 h-3.5 text-amber-400" />
          Fun Zone
        </router-link>
      </nav>

      <!-- Right Actions -->
      <div class="flex items-center gap-3">
        
        <!-- Super Admin Badge / Link -->
        <router-link
          v-if="auth.isStaff"
          to="/admin"
          class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-chocolate-800/80 text-mint-300 border border-mint-500/30 hover:bg-mint-950/40 hover:border-mint-400 transition-all shadow-glow-mint"
        >
          <ShieldAlert class="w-4 h-4 text-mint-400" />
          <span>Vipul Admin</span>
        </router-link>

        <!-- Notifications Bell -->
        <div class="relative">
          <button 
            @click="showNotifMenu = !showNotifMenu; showUserMenu = false"
            class="relative p-2 rounded-xl text-cream-200 hover:text-cream-50 hover:bg-chocolate-800/60 transition-colors"
          >
            <Bell class="w-5 h-5" />
            <span 
              v-if="notifStore.unreadCount > 0"
              class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-mint-400 ring-2 ring-chocolate-950 animate-pulse"
            />
          </button>

          <!-- Notifications Dropdown -->
          <div 
            v-if="showNotifMenu"
            class="absolute right-0 mt-2 w-80 sm:w-96 glass-panel-glow rounded-2xl shadow-2xl p-4 border border-chocolate-700/80 z-50 text-cream-100"
          >
            <div class="flex items-center justify-between pb-3 border-b border-chocolate-800">
              <h4 class="font-display font-semibold text-sm text-cream-50 flex items-center gap-2">
                <Bell class="w-4 h-4 text-mint-400" />
                Notifications
              </h4>
              <button 
                @click="markAllNotificationsAsRead"
                class="text-xs text-mint-400 hover:text-mint-300 font-medium"
              >
                Mark all read
              </button>
            </div>

            <div class="mt-3 space-y-2.5 max-h-72 overflow-y-auto pr-1">
              <p v-if="notificationError || notifStore.errorMessage" class="px-2 text-[11px] text-rose-300">
                {{ notificationError || notifStore.errorMessage }}
              </p>
              <div 
                v-for="notif in notifStore.notifications" 
                :key="notif.id"
                @click="markNotificationAsRead(notif.id)"
                class="p-2.5 rounded-xl text-xs transition-colors cursor-pointer flex items-start gap-3"
                :class="notif.is_read ? 'bg-chocolate-900/30 text-cream-300' : 'bg-chocolate-900/80 text-cream-100 border border-mint-500/20'"
              >
                <img 
                  :src="notif.actor?.avatar_url || '/assets/logo.jpg'" 
                  class="w-8 h-8 rounded-full object-cover shrink-0 border border-chocolate-700" 
                />
                <div class="flex-1">
                  <p class="font-medium leading-snug">{{ notif.message }}</p>
                  <span class="text-[10px] text-cream-400/60 mt-1 block">Just now</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- User Profile Avatar & Dropdown -->
        <div class="relative">
          <button 
            @click="showUserMenu = !showUserMenu; showNotifMenu = false"
            class="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-chocolate-900/80 border border-chocolate-700 hover:border-mint-400/50 transition-all"
          >
            <div class="relative">
              <img 
                :src="auth.profile?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'" 
                class="w-8 h-8 rounded-full object-cover ring-1 ring-mint-400/60" 
              />
              <span class="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-mint-400 ring-2 ring-chocolate-900"></span>
            </div>
            <span class="hidden sm:inline text-xs font-semibold text-cream-100">
              {{ auth.profile?.full_name?.split(' ')[0] || 'Vipul' }}
            </span>
          </button>

          <!-- User Menu Dropdown -->
          <div 
            v-if="showUserMenu"
            class="absolute right-0 mt-2 w-72 glass-panel-glow rounded-2xl shadow-2xl p-3 border border-chocolate-700/80 z-50 text-cream-100"
          >
            <!-- User Info Header -->
            <div class="p-2 border-b border-chocolate-800/80 flex items-center gap-3">
              <img 
                :src="auth.profile?.avatar_url" 
                class="w-10 h-10 rounded-full object-cover border border-mint-400"
              />
              <div class="overflow-hidden">
                <p class="font-display font-bold text-sm text-cream-50 truncate flex items-center gap-1.5">
                  {{ auth.profile?.full_name }}
                  <CheckCircle class="w-3.5 h-3.5 text-mint-400 shrink-0" />
                </p>
                <p class="text-xs text-mint-400/80 truncate">@{{ auth.profile?.username }}</p>
                <span class="inline-block mt-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-chocolate-800 text-cream-300">
                  {{ auth.userRole }}
                </span>
              </div>
            </div>

            <!-- Links -->
            <div class="py-2 space-y-1">
              <router-link 
                :to="'/profile/' + auth.profile?.username" 
                @click="showUserMenu = false"
                class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-cream-200 hover:bg-chocolate-800/80 hover:text-mint-300 transition-colors"
              >
                <User class="w-4 h-4" />
                My Profile
              </router-link>

              <router-link 
                v-if="auth.isStaff"
                to="/admin" 
                @click="showUserMenu = false"
                class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-mint-300 hover:bg-chocolate-800/80 transition-colors"
              >
                <ShieldAlert class="w-4 h-4 text-mint-400" />
                Super Admin Command
              </router-link>
            </div>

            <!-- Quick Switcher for Testing Different Circle Friends (DEVELOPMENT ONLY) -->
            <div v-if="auth.isDev" class="pt-2 border-t border-chocolate-800/80">
              <p class="text-[10px] uppercase font-bold text-cream-400/70 px-3 mb-1">
                Demo Switch Persona (Dev Only)
              </p>
              <div class="grid grid-cols-3 gap-1 px-1">
                <button
                  v-for="p in SEED_PROFILES.slice(0, 6)"
                  :key="p.id"
                  @click="selectPersona(p)"
                  class="flex flex-col items-center p-1.5 rounded-xl hover:bg-chocolate-800/80 transition-all text-center"
                  :class="auth.profile?.id === p.id ? 'bg-mint-500/20 ring-1 ring-mint-400' : ''"
                >
                  <img :src="p.avatar_url" class="w-7 h-7 rounded-full object-cover mb-1" />
                  <span class="text-[10px] text-cream-200 truncate w-full">{{ p.username }}</span>
                </button>
              </div>
            </div>

            <div class="pt-2 mt-2 border-t border-chocolate-800/80">
              <button 
                @click="handleLogout"
                class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-950/40 transition-colors"
              >
                <LogOut class="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>

        <!-- Mobile Menu Toggle Button -->
        <button 
          @click="showMobileMenu = !showMobileMenu"
          class="md:hidden p-2 rounded-xl text-cream-200 hover:bg-chocolate-800/60"
        >
          <Menu v-if="!showMobileMenu" class="w-6 h-6" />
          <X v-else class="w-6 h-6" />
        </button>

      </div>
    </div>

    <!-- Mobile Drawer Menu -->
    <div 
      v-if="showMobileMenu"
      class="md:hidden glass-panel border-b border-chocolate-800 px-4 py-4 space-y-2 animate-fade-scale"
    >
      <router-link 
        to="/" 
        @click="showMobileMenu = false"
        class="block px-4 py-2.5 rounded-xl text-sm font-medium text-cream-100 hover:bg-chocolate-800/80"
      >
        Feed
      </router-link>
      <router-link 
        to="/moments" 
        @click="showMobileMenu = false"
        class="block px-4 py-2.5 rounded-xl text-sm font-medium text-cream-100 hover:bg-chocolate-800/80"
      >
        Moments (Stories)
      </router-link>
      <router-link 
        to="/chat" 
        @click="showMobileMenu = false"
        class="block px-4 py-2.5 rounded-xl text-sm font-medium text-cream-100 hover:bg-chocolate-800/80"
      >
        Chat (Homies HQ)
      </router-link>
      <router-link 
        to="/memories" 
        @click="showMobileMenu = false"
        class="block px-4 py-2.5 rounded-xl text-sm font-medium text-cream-100 hover:bg-chocolate-800/80"
      >
        Shared Memories & Albums
      </router-link>
      <router-link 
        to="/events" 
        @click="showMobileMenu = false"
        class="block px-4 py-2.5 rounded-xl text-sm font-medium text-cream-100 hover:bg-chocolate-800/80"
      >
        Events & Meetups
      </router-link>
      <router-link 
        to="/fun" 
        @click="showMobileMenu = false"
        class="block px-4 py-2.5 rounded-xl text-sm font-medium text-cream-100 hover:bg-chocolate-800/80"
      >
        Polls & Fun Zone
      </router-link>
      <router-link 
        v-if="auth.isStaff"
        to="/admin" 
        @click="showMobileMenu = false"
        class="block px-4 py-2.5 rounded-xl text-sm font-semibold text-mint-400 bg-chocolate-900 border border-mint-500/30"
      >
        🛡️ Vipul Super Admin Center
      </router-link>
    </div>
  </header>
</template>
