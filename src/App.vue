<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from './stores/auth'
import Navbar from './components/Navbar.vue'
import BottomNav from './components/BottomNav.vue'
import CreatePostModal from './components/CreatePostModal.vue'

const route = useRoute()
const auth = useAuthStore()

const showCreateModal = ref(false)

onMounted(async () => {
  await auth.initAuth()
})
</script>

<template>
  <div class="min-h-screen flex flex-col bg-chocolate-950 text-cream-100 selection:bg-mint-500 selection:text-chocolate-950 font-sans pb-16 sm:pb-0">
    <!-- Navbar (Hidden on Login & Register) -->
    <Navbar v-if="auth.isAuthenticated && route.name !== 'login' && route.name !== 'register'" />

    <!-- Main Content View -->
    <div class="flex-1">
      <router-view />
    </div>

    <!-- Mobile Floating Bottom Navigation -->
    <BottomNav 
      v-if="auth.isAuthenticated && route.name !== 'login' && route.name !== 'register'"
      @open-create="showCreateModal = true" 
    />

    <!-- Global Create Post Modal from Bottom Nav -->
    <CreatePostModal 
      v-if="showCreateModal" 
      @close="showCreateModal = false" 
    />
  </div>
</template>
