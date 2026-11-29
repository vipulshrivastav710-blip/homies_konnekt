<script setup lang="ts">
defineProps<{
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}>()
</script>

<template>
  <div class="flex items-center gap-3 select-none">
    <div 
      class="relative overflow-hidden rounded-xl bg-chocolate-900 border border-chocolate-700/60 shadow-md flex items-center justify-center shrink-0"
      :class="{
        'w-9 h-9': size === 'sm',
        'w-12 h-12': size === 'md' || !size,
        'w-16 h-16': size === 'lg'
      }"
    >
      <img 
        src="/assets/logo.jpg" 
        alt="Homies Connect Official Logo" 
        class="w-full h-full object-cover"
      />
    </div>

    <div>
      <div class="flex items-center gap-2">
        <span 
          class="font-display font-bold tracking-tight text-cream-50 leading-none"
          :class="{
            'text-base': size === 'sm',
            'text-xl': size === 'md' || !size,
            'text-2xl': size === 'lg'
          }"
        >
          Homies <span class="text-mint-400">Connect</span>
        </span>
        <span 
          v-if="size !== 'sm'"
          class="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-mint-500/10 text-mint-400 border border-mint-500/20"
        >
          Private
        </span>
      </div>
      <p 
        v-if="showTagline !== false" 
        class="text-xs text-cream-300/70 font-script italic mt-0.5 tracking-wide"
      >
        Stay Connected With Your Loved Ones.
      </p>
    </div>
  </div>
</template>
