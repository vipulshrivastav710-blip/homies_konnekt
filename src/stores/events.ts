import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_EVENTS } from '../lib/mockData'
import { Event } from '../types'
import { useAuthStore } from './auth'

export const useEventsStore = defineStore('events', () => {
  const events = ref<Event[]>(JSON.parse(JSON.stringify(SEED_EVENTS)))
  const activeFilter = ref<'all' | 'birthday' | 'meetup' | 'plans'>('all')

  async function fetchEvents() {
    if (!isSupabaseConfigured) return
    try {
      const { data, error } = await supabase
        .from('events')
        .select(`*, creator:profiles(*)`)
        .order('start_time', { ascending: true })

      if (!error && data && data.length > 0) {
        events.value = data
      }
    } catch (e) {
      console.warn('Events fetch error:', e)
    }
  }

  async function createEvent(payload: {
    title: string
    description: string
    eventType: Event['event_type']
    locationName: string
    locationAddress?: string
    startTime: string
    endTime?: string
    coverUrl?: string
    isSpontaneousPlan?: boolean
  }) {
    const auth = useAuthStore()
    if (!auth.profile) return

    const newEvt: Event = {
      id: 'evt-' + Date.now(),
      title: payload.title,
      description: payload.description,
      cover_url: payload.coverUrl || 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
      event_type: payload.eventType,
      location_name: payload.locationName,
      location_address: payload.locationAddress,
      start_time: payload.startTime,
      end_time: payload.endTime,
      created_by: auth.profile.id,
      creator: auth.profile,
      is_spontaneous_plan: payload.isSpontaneousPlan || false,
      created_at: new Date().toISOString(),
      going_count: 1,
      interested_count: 0,
      my_status: 'going'
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase.from('events').insert({
        title: payload.title,
        description: payload.description,
        cover_url: newEvt.cover_url,
        event_type: payload.eventType,
        location_name: payload.locationName,
        location_address: payload.locationAddress,
        start_time: payload.startTime,
        end_time: payload.endTime,
        created_by: auth.profile.id,
        is_spontaneous_plan: payload.isSpontaneousPlan
      }).select().single()

      if (!error && data) {
        newEvt.id = data.id
      }
    }

    events.value.unshift(newEvt)
    return newEvt
  }

  async function setRsvp(eventId: string, status: 'going' | 'interested' | 'not_going') {
    const auth = useAuthStore()
    const evt = events.value.find(e => e.id === eventId)
    if (!evt) return

    const previousStatus = evt.my_status

    if (previousStatus === 'going') evt.going_count = Math.max(0, evt.going_count - 1)
    if (previousStatus === 'interested') evt.interested_count = Math.max(0, evt.interested_count - 1)

    if (status === 'going') evt.going_count += 1
    if (status === 'interested') evt.interested_count += 1

    evt.my_status = status

    if (isSupabaseConfigured && auth.profile) {
      await supabase.from('event_participants').upsert({
        event_id: eventId,
        user_id: auth.profile.id,
        status
      }, { onConflict: 'event_id,user_id' })
    }
  }

  return {
    events,
    activeFilter,
    fetchEvents,
    createEvent,
    setRsvp
  }
})
