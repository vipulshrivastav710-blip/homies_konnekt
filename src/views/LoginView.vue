<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import BrandLogo from '../components/BrandLogo.vue'
import { ArrowRight, Loader2, Mail, Phone, ShieldCheck } from 'lucide-vue-next'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const method = ref<'email' | 'sms'>('email')
const contact = ref('')
const otp = ref('')
const otpSent = ref(false)
const errorMessage = ref('')

function getRedirectPath() {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/'
}

async function handleSendOtp() {
  errorMessage.value = ''
  try {
    await auth.startOtpLogin(method.value, contact.value)
    otpSent.value = true
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'Unable to send a verification code.'
  }
}

async function handleVerifyOtp() {
  errorMessage.value = ''
  try {
    await auth.verifyLoginOtp(method.value, contact.value, otp.value)
    await router.push(getRedirectPath())
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'OTP verification failed.'
  }
}

async function handleGoogleSignIn() {
  errorMessage.value = ''
  try {
    await auth.startGoogleLogin()
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'Google sign-in failed.'
  }
}

async function quickDemoLogin(persona: 'vipul' | 'roxy') {
  try {
    await auth.login(persona, persona === 'vipul' ? 'vipul123' : 'password123')
    await router.push(getRedirectPath())
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'Demo sign-in failed.'
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden bg-gradient-to-b from-chocolate-950 via-chocolate-900 to-chocolate-950">
    <div class="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-mint-500/10 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute bottom-10 right-10 w-80 h-80 bg-chocolate-600/20 rounded-full blur-3xl pointer-events-none"></div>
    <div class="w-full max-w-md glass-panel-glow rounded-3xl p-6 sm:p-8 border border-chocolate-700/80 shadow-2xl relative z-10 text-cream-100">
      <div class="flex flex-col items-center text-center mb-6">
        <BrandLogo :size="'lg'" :show-tagline="false" />
        <h1 class="font-display font-extrabold text-2xl text-cream-50 mt-4 tracking-tight">
          Welcome to <span class="text-mint-400">Homies Connect</span>
        </h1>
        <p class="text-xs text-cream-300 font-script italic mt-1">Stay Connected With Your Loved Ones.</p>
        <span class="inline-block mt-2 text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full bg-chocolate-900 text-mint-400 border border-mint-500/30">
          Private Circle · Invitation required
        </span>
      </div>

      <div v-if="errorMessage" role="alert" class="mb-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200">
        {{ errorMessage }}
      </div>

      <div v-if="!otpSent" class="grid grid-cols-2 gap-2 mb-4">
        <button type="button" @click="method = 'email'; contact = ''" class="py-2 rounded-xl border text-xs font-semibold" :class="method === 'email' ? 'border-mint-400 text-mint-300 bg-mint-500/10' : 'border-chocolate-700 text-cream-300'">
          <Mail class="w-4 h-4 inline mr-1" /> Email OTP
        </button>
        <button type="button" @click="method = 'sms'; contact = ''" class="py-2 rounded-xl border text-xs font-semibold" :class="method === 'sms' ? 'border-mint-400 text-mint-300 bg-mint-500/10' : 'border-chocolate-700 text-cream-300'">
          <Phone class="w-4 h-4 inline mr-1" /> SMS OTP
        </button>
      </div>

      <form v-if="!otpSent" @submit.prevent="handleSendOtp" class="space-y-4">
        <label class="text-xs font-semibold text-cream-300 block">
          {{ method === 'sms' ? 'Phone number' : 'Email address' }}
          <span class="relative block mt-1">
            <Phone v-if="method === 'sms'" class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <Mail v-else class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <input v-model="contact" :type="method === 'sms' ? 'tel' : 'email'" required :autocomplete="method === 'sms' ? 'tel' : 'email'" :placeholder="method === 'sms' ? '+15551234567' : 'you@gmail.com'" class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </span>
        </label>
        <button type="submit" :disabled="auth.isLoading" class="w-full py-3 rounded-2xl bg-gradient-to-r from-mint-500 to-mint-600 hover:from-mint-400 hover:to-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint transition-all flex items-center justify-center gap-2">
          <Loader2 v-if="auth.isLoading" class="w-4 h-4 animate-spin" />
          Send sign-in code
          <ArrowRight v-if="!auth.isLoading" class="w-4 h-4" />
        </button>
        <button type="button" :disabled="auth.isLoading" @click="handleGoogleSignIn" class="w-full py-3 rounded-2xl bg-white text-gray-800 font-bold text-xs flex items-center justify-center gap-2">
          <ShieldCheck class="w-4 h-4" /> Continue with Google
        </button>
      </form>

      <form v-else @submit.prevent="handleVerifyOtp" class="space-y-4">
        <p class="text-xs text-cream-300 text-center">Enter the verification code sent to {{ contact }}.</p>
        <label class="text-xs font-semibold text-mint-400 block">
          Verification code
          <input v-model="otp" type="text" inputmode="numeric" autocomplete="one-time-code" required class="mt-1 w-full bg-chocolate-900 border border-chocolate-700 rounded-2xl px-4 py-3 text-sm text-cream-50 tracking-widest" />
        </label>
        <button type="submit" :disabled="auth.isLoading" class="w-full py-3 rounded-2xl bg-gradient-to-r from-mint-500 to-mint-600 text-chocolate-950 font-bold text-xs flex items-center justify-center gap-2">
          <Loader2 v-if="auth.isLoading" class="w-4 h-4 animate-spin" />
          Verify and sign in
        </button>
        <button type="button" @click="otpSent = false" class="w-full text-xs text-cream-300 hover:text-mint-300">Use a different method</button>
      </form>

      <div v-if="auth.isDev" class="mt-6 pt-5 border-t border-chocolate-800/80">
        <p class="text-[11px] text-cream-400/80 text-center mb-2.5">Fast Demo Access (development only):</p>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" @click="quickDemoLogin('vipul')" class="py-2 px-3 rounded-xl bg-chocolate-900 hover:bg-chocolate-800 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5">
            <ShieldCheck class="w-4 h-4 text-amber-400" /> Vipul
          </button>
          <button type="button" @click="quickDemoLogin('roxy')" class="py-2 px-3 rounded-xl bg-chocolate-900 hover:bg-chocolate-800 border border-mint-500/40 text-mint-300 text-xs font-bold">Roxy</button>
        </div>
      </div>

      <div class="mt-6 text-center text-xs text-cream-300">
        Have an invitation key?
        <router-link to="/register" class="text-mint-400 font-bold hover:underline">Activate Membership</router-link>
      </div>
    </div>
  </div>
</template>
