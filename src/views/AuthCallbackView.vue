<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const errorMessage = ref('')

onMounted(async () => {
  try {
    await auth.handleOAuthCallback()
    await router.replace('/')
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'Google sign-in could not be completed.'
  }
})
</script>

<template>
  <main class="min-h-screen flex items-center justify-center bg-chocolate-950 text-cream-100 p-6">
    <div class="max-w-md text-center">
      <p v-if="!errorMessage" class="text-sm">Completing secure sign-in…</p>
      <div v-else role="alert" class="space-y-4">
        <p class="text-sm text-rose-200">{{ errorMessage }}</p>
        <router-link to="/login" class="text-mint-400 underline">Return to sign in</router-link>
      </div>
    </div>
  </main>
</template>
