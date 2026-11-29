import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { SEED_NOTIFICATIONS } from '../lib/mockData'
import { AppNotification } from '../types'

export const useNotificationStore = defineStore('notifications', () => {
  const notifications = ref<AppNotification[]>(JSON.parse(JSON.stringify(SEED_NOTIFICATIONS)))

  const unreadCount = computed(() => notifications.value.filter(n => !n.is_read).length)

  function markAsRead(id: string) {
    const item = notifications.value.find(n => n.id === id)
    if (item) item.is_read = true
  }

  function markAllAsRead() {
    notifications.value.forEach(n => { n.is_read = true })
  }

  function addNotification(notif: Omit<AppNotification, 'id' | 'created_at' | 'is_read'>) {
    notifications.value.unshift({
      ...notif,
      id: 'notif-' + Date.now(),
      is_read: false,
      created_at: new Date().toISOString()
    })
  }

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    addNotification
  }
})
