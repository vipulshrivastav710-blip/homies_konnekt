import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_NOTIFICATIONS } from '../lib/mockData'
import type { AppNotification } from '../types'
import { useAuthStore } from './auth'
import type { RealtimeChannel } from '@supabase/supabase-js'

export const useNotificationStore = defineStore('notifications', () => {
  const usePreviewData = import.meta.env.DEV && !isSupabaseConfigured
  const notifications = ref<AppNotification[]>(
    usePreviewData ? JSON.parse(JSON.stringify(SEED_NOTIFICATIONS)) : []
  )
  const errorMessage = ref<string | null>(null)
  const unreadCount = computed(() => notifications.value.filter(notification => !notification.is_read).length)
  let notificationChannel: RealtimeChannel | null = null

  async function fetchNotifications() {
    if (!isSupabaseConfigured) return
    const auth = useAuthStore()
    if (!auth.profile) {
      notifications.value = []
      return
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*, actor:profiles(*)')
      .eq('recipient_id', auth.profile.id)
      .order('created_at', { ascending: false })
    if (error) throw error
    notifications.value = (data || []) as AppNotification[]
  }

  function subscribe() {
    const auth = useAuthStore()
    if (!isSupabaseConfigured || !auth.profile || notificationChannel) return

    notificationChannel = supabase
      .channel(`notifications:${auth.profile.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `recipient_id=eq.${auth.profile.id}`
      }, () => {
        void fetchNotifications().catch(error => {
          errorMessage.value = error instanceof Error ? error.message : 'Unable to refresh notifications.'
        })
      })
      .subscribe()
  }

  function unsubscribe() {
    if (!notificationChannel) return
    supabase.removeChannel(notificationChannel)
    notificationChannel = null
  }

  async function markAsRead(id: string) {
    const item = notifications.value.find(notification => notification.id === id)
    if (!item || item.is_read) return
    const auth = useAuthStore()
    if (isSupabaseConfigured) {
      if (!auth.profile) throw new Error('You must be signed in to update notifications.')
      const { error } = await supabase.from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq('recipient_id', auth.profile.id)
      if (error) throw error
    }
    item.is_read = true
  }

  async function markAllAsRead() {
    const auth = useAuthStore()
    if (isSupabaseConfigured) {
      if (!auth.profile) throw new Error('You must be signed in to update notifications.')
      const { error } = await supabase.from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', auth.profile.id)
        .eq('is_read', false)
      if (error) throw error
    }
    notifications.value.forEach(notification => { notification.is_read = true })
  }

  async function addNotification(notif: Omit<AppNotification, 'id' | 'created_at' | 'is_read'>) {
    if (isSupabaseConfigured) {
      throw new Error('Production notifications are created by trusted server-side workflows.')
    }
    notifications.value.unshift({
      ...notif,
      id: `notif-${Date.now()}`,
      is_read: false,
      created_at: new Date().toISOString()
    })
  }

  return {
    notifications,
    unreadCount,
    errorMessage,
    fetchNotifications,
    subscribe,
    unsubscribe,
    markAsRead,
    markAllAsRead,
    addNotification
  }
})
