<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import BrandLogo from '../components/BrandLogo.vue'
import { Key, Lock, Mail, User, ShieldCheck, ArrowRight, Loader2 } from 'lucide-vue-next'
import confetti from 'canvas-confetti'

const router = useRouter()
const auth = useAuthStore()

const fullName = ref('')
const username = ref('')
const email = ref('')
const password = ref('')
const inviteCode = ref('HOMIES-VIPUL-FOUNDER') // Pre-filled default key for convenience
const errorMessage = ref('')

async function handleRegister() {
  errorMessage.value = ''
  if (!inviteCode.value.trim()) {
    errorMessage.value = 'An Invitation Key is mandatory to register.'
    return
  }

  try {
    await auth.register({
      fullName: fullName.value,
      username: username.value,
      email: email.value,
      password: password.value,
      inviteCode: inviteCode.value
    })

    confetti({ particleCount: 50, spread: 80 })
    alert('🎉 Welcome to the Homies Connect Circle!')
    router.push('/')
  } catch (err: any) {
    errorMessage.value = err.message || 'Registration failed'
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden bg-gradient-to-b from-chocolate-950 via-chocolate-900 to-chocolate-950">
    
    <!-- Ambient Glow Effects -->
    <div class="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-mint-500/10 rounded-full blur-3xl pointer-events-none"></div>

    <div class="w-full max-w-md glass-panel-glow rounded-3xl p-6 sm:p-8 border border-chocolate-700/80 shadow-2xl relative z-10 text-cream-100">
      
      <!-- Brand Logo Header -->
      <div class="flex flex-col items-center text-center mb-6">
        <BrandLogo :size="'md'" :show-tagline="false" />
        <h1 class="font-display font-extrabold text-2xl text-cream-50 mt-3 tracking-tight">
          Private Circle Activation
        </h1>
        <p class="text-xs text-cream-300 font-script italic mt-0.5">
          "Stay Connected With Your Loved Ones."
        </p>
      </div>

      <!-- Private Notice Box -->
      <div class="mb-5 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2.5">
        <Key class="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>Homies Connect is strictly invite-only. You must possess an active verification key authorized by Founder <strong>Vipul</strong>.</span>
      </div>

      <!-- Error Alert -->
      <div v-if="errorMessage" class="mb-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200">
        {{ errorMessage }}
      </div>

      <!-- Form -->
      <form @submit.prevent="handleRegister" class="space-y-3.5">
        <!-- Invite Code -->
        <div>
          <label class="text-xs font-semibold text-mint-400 block mb-1">Invitation Key *</label>
          <div class="relative">
            <Key class="w-4 h-4 text-mint-400 absolute left-3.5 top-3" />
            <input 
              v-model="inviteCode"
              type="text" 
              required
              placeholder="e.g. HOMIES-VIPUL-FOUNDER"
              class="w-full bg-chocolate-900 border-2 border-mint-500/50 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-cream-50 font-mono tracking-wider uppercase focus:outline-none focus:border-mint-400"
            />
          </div>
        </div>

        <!-- Full Name -->
        <div>
          <label class="text-xs font-semibold text-cream-300 block mb-1">Full Name</label>
          <div class="relative">
            <User class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <input 
              v-model="fullName"
              type="text" 
              required
              placeholder="e.g. Leo Hayes"
              class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl pl-10 pr-4 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400"
            />
          </div>
        </div>

        <!-- Username -->
        <div>
          <label class="text-xs font-semibold text-cream-300 block mb-1">Unique Username</label>
          <input 
            v-model="username"
            type="text" 
            required
            placeholder="e.g. leohayes"
            class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl px-4 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400 lowercase"
          />
        </div>

        <!-- Email -->
        <div>
          <label class="text-xs font-semibold text-cream-300 block mb-1">Email Address</label>
          <div class="relative">
            <Mail class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <input 
              v-model="email"
              type="email" 
              required
              placeholder="leo@example.com"
              class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl pl-10 pr-4 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400"
            />
          </div>
        </div>

        <!-- Password -->
        <div>
          <label class="text-xs font-semibold text-cream-300 block mb-1">Password</label>
          <div class="relative">
            <Lock class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <input 
              v-model="password"
              type="password" 
              required
              placeholder="••••••••"
              class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl pl-10 pr-4 py-2 text-xs text-cream-50 focus:outline-none focus:border-mint-400"
            />
          </div>
        </div>

        <button 
          type="submit"
          :disabled="auth.isLoading"
          class="w-full mt-2 py-3 rounded-2xl bg-gradient-to-r from-mint-500 to-mint-600 hover:from-mint-400 hover:to-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint transition-all flex items-center justify-center gap-2"
        >
          <Loader2 v-if="auth.isLoading" class="w-4 h-4 animate-spin" />
          <span>Verify Key & Join Circle</span>
          <ArrowRight v-if="!auth.isLoading" class="w-4 h-4" />
        </button>
      </form>

      <!-- Already registered -->
      <div class="mt-5 text-center text-xs text-cream-300">
        Already an approved member? 
        <router-link to="/login" class="text-mint-400 font-bold hover:underline">
          Sign In
        </router-link>
      </div>

    </div>
  </div>
</template>
