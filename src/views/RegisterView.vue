<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import BrandLogo from '../components/BrandLogo.vue'
import { ArrowRight, Key, Loader2, Mail, Phone, User } from 'lucide-vue-next'

const router = useRouter()
const auth = useAuthStore()
const fullName = ref('')
const username = ref('')
const contact = ref('')
const otp = ref('')
const inviteCode = ref('')
const method = ref<'email' | 'sms' | 'google'>('email')
const otpSent = ref(false)
const errorMessage = ref('')

async function handleStartRegistration() {
  errorMessage.value = ''

  try {
    await auth.startRegistration(method.value, {
      method: method.value,
      fullName: fullName.value,
      username: username.value,
      inviteCode: inviteCode.value,
      ...(method.value === 'sms' ? { phone: contact.value } : {}),
      ...(method.value === 'email' ? { email: contact.value } : {})
    })
    if (method.value !== 'google') otpSent.value = true
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'Registration failed.'
  }
}

async function handleVerifyOtp() {
  errorMessage.value = ''
  if (method.value === 'google') return

  try {
    await auth.verifyRegistrationOtp(method.value, contact.value, otp.value)
    await router.push('/')
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'OTP verification failed.'
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden bg-gradient-to-b from-chocolate-950 via-chocolate-900 to-chocolate-950">
    <div class="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-mint-500/10 rounded-full blur-3xl pointer-events-none"></div>
    <div class="w-full max-w-md glass-panel-glow rounded-3xl p-6 sm:p-8 border border-chocolate-700/80 shadow-2xl relative z-10 text-cream-100">
      <div class="flex flex-col items-center text-center mb-6">
        <BrandLogo :size="'md'" :show-tagline="false" />
        <h1 class="font-display font-extrabold text-2xl text-cream-50 mt-3 tracking-tight">Private Circle Activation</h1>
        <p class="text-xs text-cream-300 font-script italic mt-0.5">Stay Connected With Your Loved Ones.</p>
      </div>

      <div class="mb-5 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
        Homies Connect is invite-only. Enter an active invitation key before verifying your email or phone.
      </div>

      <div v-if="errorMessage" role="alert" class="mb-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200">
        {{ errorMessage }}
      </div>

      <div v-if="!otpSent" class="grid grid-cols-3 gap-2 mb-4">
        <button type="button" @click="method = 'email'; contact = ''" class="py-2 rounded-xl border text-xs font-semibold" :class="method === 'email' ? 'border-mint-400 text-mint-300 bg-mint-500/10' : 'border-chocolate-700 text-cream-300'">Email OTP</button>
        <button type="button" @click="method = 'sms'; contact = ''" class="py-2 rounded-xl border text-xs font-semibold" :class="method === 'sms' ? 'border-mint-400 text-mint-300 bg-mint-500/10' : 'border-chocolate-700 text-cream-300'">SMS OTP</button>
        <button type="button" @click="method = 'google'; contact = ''" class="py-2 rounded-xl border text-xs font-semibold" :class="method === 'google' ? 'border-mint-400 text-mint-300 bg-mint-500/10' : 'border-chocolate-700 text-cream-300'">Google</button>
      </div>

      <form v-if="!otpSent" @submit.prevent="handleStartRegistration" class="space-y-3.5">
        <label class="text-xs font-semibold text-mint-400 block">
          Invitation key *
          <span class="relative block mt-1">
            <Key class="w-4 h-4 text-mint-400 absolute left-3.5 top-3" />
            <input v-model="inviteCode" type="text" required autocomplete="off" placeholder="Enter your invitation key" class="w-full bg-chocolate-900 border-2 border-mint-500/50 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-cream-50 font-mono tracking-wider uppercase focus:outline-none focus:border-mint-400" />
          </span>
        </label>

        <label class="text-xs font-semibold text-cream-300 block">
          Full name
          <span class="relative block mt-1">
            <User class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <input v-model="fullName" type="text" required autocomplete="name" class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </span>
        </label>

        <label class="text-xs font-semibold text-cream-300 block">
          Username
          <input v-model="username" type="text" required minlength="3" autocomplete="username" class="mt-1 w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl px-4 py-2.5 text-xs text-cream-50 lowercase focus:outline-none focus:border-mint-400" />
        </label>

        <label v-if="method !== 'google'" class="text-xs font-semibold text-cream-300 block">
          {{ method === 'sms' ? 'Phone number' : 'Email address' }}
          <span class="relative block mt-1">
            <Phone v-if="method === 'sms'" class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <Mail v-else class="w-4 h-4 text-cream-400 absolute left-3.5 top-3" />
            <input v-model="contact" :type="method === 'sms' ? 'tel' : 'email'" required :autocomplete="method === 'sms' ? 'tel' : 'email'" :placeholder="method === 'sms' ? '+15551234567' : 'you@gmail.com'" class="w-full bg-chocolate-900/90 border border-chocolate-700 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-cream-50 focus:outline-none focus:border-mint-400" />
          </span>
        </label>
        <p v-else class="text-xs text-cream-300">Continue with the Google account you want to use for this invited membership.</p>

        <button type="submit" :disabled="auth.isLoading" class="w-full mt-2 py-3 rounded-2xl bg-gradient-to-r from-mint-500 to-mint-600 hover:from-mint-400 hover:to-mint-500 text-chocolate-950 font-bold text-xs shadow-glow-mint transition-all flex items-center justify-center gap-2">
          <Loader2 v-if="auth.isLoading" class="w-4 h-4 animate-spin" />
          <span>{{ method === 'google' ? 'Continue with Google' : 'Send verification code' }}</span>
          <ArrowRight v-if="!auth.isLoading" class="w-4 h-4" />
        </button>
      </form>

      <form v-else @submit.prevent="handleVerifyOtp" class="space-y-3.5">
        <p class="text-xs text-cream-300 text-center">Enter the verification code sent to {{ contact }}.</p>
        <label class="text-xs font-semibold text-mint-400 block">
          Verification code
          <input v-model="otp" type="text" inputmode="numeric" autocomplete="one-time-code" required class="mt-1 w-full bg-chocolate-900 border border-chocolate-700 rounded-2xl px-4 py-3 text-sm text-cream-50 tracking-widest" />
        </label>
        <button type="submit" :disabled="auth.isLoading" class="w-full py-3 rounded-2xl bg-gradient-to-r from-mint-500 to-mint-600 text-chocolate-950 font-bold text-xs flex items-center justify-center gap-2">
          <Loader2 v-if="auth.isLoading" class="w-4 h-4 animate-spin" />
          Verify and join
        </button>
        <button type="button" @click="otpSent = false" class="w-full text-xs text-cream-300 hover:text-mint-300">Use a different method</button>
      </form>

      <div class="mt-5 text-center text-xs text-cream-300">
        Already an approved member?
        <router-link to="/login" class="text-mint-400 font-bold hover:underline">Sign In</router-link>
      </div>
    </div>
  </div>
</template>
