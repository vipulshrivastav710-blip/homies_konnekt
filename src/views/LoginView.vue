<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import BrandLogo from '../components/BrandLogo.vue'
import { Lock, Mail, ArrowRight, ShieldCheck, Sparkles, Loader2 } from 'lucide-vue-next'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const errorMessage = ref('')

async function handleLogin() {
  errorMessage.value = ''
  try {
    await auth.login(email.value.trim(), password.value)
    const dest = (route.query.redirect as string) || '/'
    router.push(dest)
  } catch (err: any) {
    errorMessage.value = err.message || 'Login failed'
  }
}

function quickDemoLogin(persona: 'vipul' | 'roxy') {
  if (persona === 'vipul') {
    email.value = 'vipul'
    password.value = 'vipul123'
  } else {
    email.value = 'roxy'
    password.value = 'password123'
  }
  handleLogin()
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden bg-gradient-to-b from-chocolate-950 via-chocolate-900 to-chocolate-950">
    
    <!-- Ambient Glow Effects -->
    <div class="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-mint-500/10 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute bottom-10 right-10 w-80 h-80 bg-chocolate-600/20 rounded-full blur-3xl pointer-events-none"></div>

    <div class="w-full max-w-md glass-panel-glow rounded-3xl p-6 sm:p-8 border border-chocolate-700/80 shadow-2xl relative z-10 text-cream-100">
      
      <!-- Brand Logo Header -->
      <div class="flex flex-col items-center text-center mb-6">
        <BrandLogo :size="'lg'" :show-tagline="false" />
        <h1 class="font-display font-extrabold text-2xl text-cream-50 mt-4 tracking-tight">
          Welcome to <span class="text-mint-400">Homies Connect</span>
        </h1>
        <p class="text-xs text-cream-300 font-script italic mt-1">
          "Stay Connected With Your Loved Ones."
        </p>
        <span class="inline-block mt-2 text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full bg-chocolate-900 text-mint-400 border border-mint-500/30">
          Founder: Vipul • Private Circle
        </span>
      </div>

      <!-- Error Alert -->
      <div v-if="errorMessage" class="mb-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200">
        {{ errorMessage }}
      </div>

      <!-- Form -->
      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label class="text-xs font-semibold text-cream-300 block mb-1">Email or Username</label>
          <div class="relative">
            <Mail class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <input 
              v-model="email"
              type="text" 
              required
              placeholder="e.g. vipul or your email"
              class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-cream-50 focus:outline-none focus:border-mint-400 transition-colors"
            />
          </div>
        </div>

        <div>
          <label class="text-xs font-semibold text-cream-300 block mb-1">Password</label>
          <div class="relative">
            <Lock class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <input 
              v-model="password"
              type="password" 
              required
              placeholder="••••••••"
              class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-cream-50 focus:outline-none focus:border-mint-400 transition-colors"
            />
          </div>
        </div>

        <button 
          type="submit"
          :disabled="auth.isLoading"
          class="w-full py-3 rounded-2xl bg-gradient-to-r from-mint-500 to-mint-600 hover:from-mint-400 hover:to-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint transition-all flex items-center justify-center gap-2"
        >
          <Loader2 v-if="auth.isLoading" class="w-4 h-4 animate-spin" />
          <span>Enter Private Circle</span>
          <ArrowRight v-if="!auth.isLoading" class="w-4 h-4" />
        </button>
      </form>

      <!-- Quick 1-Click Persona Login (DEV ONLY) -->
      <div v-if="auth.isDev" class="mt-6 pt-5 border-t border-chocolate-800/80">
        <p class="text-[11px] text-cream-400/80 text-center mb-2.5">
          Fast Demo Access (Dev Only):
        </p>
        <div class="grid grid-cols-2 gap-2">
          <button 
            type="button"
            @click="quickDemoLogin('vipul')"
            class="py-2 px-3 rounded-xl bg-chocolate-900 hover:bg-chocolate-800 border border-amber-500/40 text-amber-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <ShieldCheck class="w-4 h-4 text-amber-400" />
            <span>Vipul (Founder)</span>
          </button>

          <button 
            type="button"
            @click="quickDemoLogin('roxy')"
            class="py-2 px-3 rounded-xl bg-chocolate-900 hover:bg-chocolate-800 border border-mint-500/40 text-mint-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <Sparkles class="w-4 h-4 text-mint-400" />
            <span>Roxy (Member)</span>
          </button>
        </div>
      </div>

      <!-- Invite only registration footer -->
      <div class="mt-6 text-center text-xs text-cream-300">
        Have an invitation key? 
        <router-link to="/register" class="text-mint-400 font-bold hover:underline">
          Activate Membership
        </router-link>
      </div>

    </div>
  </div>
</template>
