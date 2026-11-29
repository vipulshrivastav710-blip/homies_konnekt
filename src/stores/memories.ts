import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { Album, Memory } from '../types'
import { VIPUL_PROFILE, SEED_PROFILES } from '../lib/mockData'
import { useAuthStore } from './auth'

const previewAlbums: Album[] = [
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
    author: SEED_PROFILES.find(profile => profile.id === 'user-sam'),
    memories_count: 12,
    created_at: '2025-11-20T00:00:00Z'
  },
  {
    id: 'alb-3',
    title: 'Homies Meetups & Dinners 🍝',
    description: 'Sunday cooking battles, messy pizza slices, and heart-to-hearts.',
    created_by: 'user-kyle',
    author: SEED_PROFILES.find(profile => profile.id === 'user-kyle'),
    memories_count: 19,
    created_at: '2026-01-10T00:00:00Z'
  }
]

const previewMemories: Memory[] = [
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
    author: SEED_PROFILES.find(profile => profile.id === 'user-roxy'),
    media_url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    caption: 'Ethan and Sam testing the loop pedals while dusk settled over the skyline.',
    memory_date: '2025-11-20',
    created_at: '2025-11-20T19:40:00Z'
  },
  {
    id: 'mem-3',
    album_id: 'alb-3',
    author_id: 'user-kyle',
    author: SEED_PROFILES.find(profile => profile.id === 'user-kyle'),
    media_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
    caption: 'Kyle’s hand-rolled ravioli dinner masterpiece! 🍽️',
    memory_date: '2026-01-11',
    created_at: '2026-01-11T20:15:00Z'
  }
]

export const useMemoriesStore = defineStore('memories', () => {
  const usePreviewData = import.meta.env.DEV && !isSupabaseConfigured
  const albums = ref<Album[]>(usePreviewData ? JSON.parse(JSON.stringify(previewAlbums)) : [])
  const memories = ref<Memory[]>(usePreviewData ? JSON.parse(JSON.stringify(previewMemories)) : [])
  const selectedAlbumId = ref<string | null>(null)

  async function fetchMemories() {
    if (!isSupabaseConfigured) return
    if (!useAuthStore().profile) {
      albums.value = []
      memories.value = []
      return
    }

    const [albumResult, memoryResult] = await Promise.all([
      supabase.from('albums').select('*, author:profiles(*)').order('created_at', { ascending: false }),
      supabase.from('memories').select('*, author:profiles(*)').order('memory_date', { ascending: false })
    ])
    if (albumResult.error) throw albumResult.error
    if (memoryResult.error) throw memoryResult.error

    const memoryCounts = new Map<string, number>()
    for (const memory of memoryResult.data || []) {
      if (memory.album_id) memoryCounts.set(memory.album_id, (memoryCounts.get(memory.album_id) || 0) + 1)
    }

    albums.value = (albumResult.data || []).map(album => ({
      ...album,
      memories_count: memoryCounts.get(album.id) || 0
    })) as Album[]
    memories.value = (memoryResult.data || []) as Memory[]
  }

  async function createAlbum(title: string, description: string, coverUrl?: string) {
    const auth = useAuthStore()
    if (!auth.profile) throw new Error('You must be signed in to create an album.')

    const newAlbum: Album = {
      id: `alb-${Date.now()}`,
      title,
      description,
      cover_url: coverUrl || 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=1200&q=80',
      created_by: auth.profile.id,
      author: auth.profile,
      memories_count: 0,
      created_at: new Date().toISOString()
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase.from('albums').insert({
        title,
        description,
        cover_url: newAlbum.cover_url,
        created_by: auth.profile.id
      }).select('*, author:profiles(*)').single()
      if (error) throw error
      Object.assign(newAlbum, data)
    }

    albums.value.unshift(newAlbum)
    return newAlbum
  }

  async function addMemory(mediaUrl: string, caption: string, albumId?: string) {
    const auth = useAuthStore()
    if (!auth.profile) throw new Error('You must be signed in to add a memory.')

    const newMemory: Memory = {
      id: `mem-${Date.now()}`,
      album_id: albumId || undefined,
      author_id: auth.profile.id,
      author: auth.profile,
      media_url: mediaUrl,
      caption,
      memory_date: new Date().toISOString().split('T')[0],
      created_at: new Date().toISOString()
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase.from('memories').insert({
        album_id: albumId || null,
        author_id: auth.profile.id,
        media_url: mediaUrl,
        caption,
        memory_date: newMemory.memory_date
      }).select('*, author:profiles(*)').single()
      if (error) throw error
      Object.assign(newMemory, data)
    }

    memories.value.unshift(newMemory)
    if (albumId) {
      const album = albums.value.find(item => item.id === albumId)
      if (album) album.memories_count = (album.memories_count || 0) + 1
    }
    return newMemory
  }

  return {
    albums,
    memories,
    selectedAlbumId,
    fetchMemories,
    createAlbum,
    addMemory
  }
})
