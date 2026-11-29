import { defineStore } from 'pinia'
import { ref } from 'vue'
import { Album, Memory } from '../types'
import { VIPUL_PROFILE, SEED_PROFILES } from '../lib/mockData'
import { useAuthStore } from './auth'

export const useMemoriesStore = defineStore('memories', () => {
  const albums = ref<Album[]>([
    {
      id: 'alb-1',
      title: 'Summer Camping & Lake Trip ⛺',
      description: 'Campfire laughs, burnt marshmallows, and dawn kayak racing.',
      cover_url: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1200&q=80',
      created_by: 'vipul-founder-id',
      author: VIPUL_PROFILE,
      memories_count: 8,
      created_at: '2025-08-15T00:00:00Z'
    },
    {
      id: 'alb-2',
      title: 'City Rooftop Jam Sessions 🎛️',
      description: 'Acoustic sets, synth beats, and unforgettable city skylines.',
      cover_url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
      created_by: 'user-sam',
      author: SEED_PROFILES.find(p => p.id === 'user-sam'),
      memories_count: 12,
      created_at: '2025-11-20T00:00:00Z'
    },
    {
      id: 'alb-3',
      title: 'Homies Meetups & Dinners 🍝',
      description: 'Sunday cooking battles, messy pizza slices, and heart-to-hearts.',
      cover_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1200&q=80',
      created_by: 'user-kyle',
      author: SEED_PROFILES.find(p => p.id === 'user-kyle'),
      memories_count: 19,
      created_at: '2026-01-10T00:00:00Z'
    }
  ])

  const memories = ref<Memory[]>([
    {
      id: 'mem-1',
      album_id: 'alb-1',
      author_id: 'vipul-founder-id',
      author: VIPUL_PROFILE,
      media_url: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1200&q=80',
      caption: 'The moment we finally got the bonfire glowing in misty weather 🔥',
      memory_date: '2025-08-16',
      created_at: '2025-08-16T22:30:00Z'
    },
    {
      id: 'mem-2',
      album_id: 'alb-2',
      author_id: 'user-roxy',
      author: SEED_PROFILES.find(p => p.id === 'user-roxy'),
      media_url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
      caption: 'Ethan and Sam testing the loop pedals while dusk settled over the skyline.',
      memory_date: '2025-11-20',
      created_at: '2025-11-20T19:40:00Z'
    },
    {
      id: 'mem-3',
      album_id: 'alb-3',
      author_id: 'user-kyle',
      author: SEED_PROFILES.find(p => p.id === 'user-kyle'),
      media_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
      caption: 'Kyle’s hand-rolled ravioli dinner masterpiece! 🍽️',
      memory_date: '2026-01-11',
      created_at: '2026-01-11T20:15:00Z'
    }
  ])

  const selectedAlbumId = ref<string | null>(null)

  function createAlbum(title: string, description: string, coverUrl?: string) {
    const auth = useAuthStore()
    if (!auth.profile) return

    const newAlb: Album = {
      id: 'alb-' + Date.now(),
      title,
      description,
      cover_url: coverUrl || 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=1200&q=80',
      created_by: auth.profile.id,
      author: auth.profile,
      memories_count: 0,
      created_at: new Date().toISOString()
    }
    albums.value.unshift(newAlb)
    return newAlb
  }

  function addMemory(mediaUrl: string, caption: string, albumId?: string) {
    const auth = useAuthStore()
    if (!auth.profile) return

    const newMem: Memory = {
      id: 'mem-' + Date.now(),
      album_id: albumId,
      author_id: auth.profile.id,
      author: auth.profile,
      media_url: mediaUrl,
      caption,
      memory_date: new Date().toISOString().split('T')[0],
      created_at: new Date().toISOString()
    }
    memories.value.unshift(newMem)

    if (albumId) {
      const targetAlb = albums.value.find(a => a.id === albumId)
      if (targetAlb) {
        targetAlb.memories_count = (targetAlb.memories_count || 0) + 1
      }
    }
    return newMem
  }

  return {
    albums,
    memories,
    selectedAlbumId,
    createAlbum,
    addMemory
  }
})
