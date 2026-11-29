import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_EVENTS } from '../lib/mockData'
import type { Event } from '../types'
import { useAuthStore } from './auth'

export const useEventsStore = defineStore('events', () => {
  const usePreviewData = import.meta.env.DEV && !isSupabaseConfigured
  const events = ref<Event[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_EVENTS)) : [])
  const activeFilter = ref<'all' | 'birthday' | 'meetup' | 'plans'>('all')

  async function fetchEvents() {
    if (!isSupabaseConfigured) return

    const auth = useAuthStore()
    if (!auth.profile) {
      events.value = []
      return
    }
    const [eventResult, participantResult] = await Promise.all([
      supabase
        .from('events')
        .select('*, creator:profiles(*)')
        .order('start_time', { ascending: true }),
      supabase.from('event_participants').select('event_id, user_id, status')
    ])
    if (eventResult.error) throw eventResult.error
    if (participantResult.error) throw participantResult.error

    const participantsByEvent = new Map<string, { going: number; interested: number; mine?: Event['my_status'] }>()
    for (const participant of participantResult.data || []) {
      const current = participantsByEvent.get(participant.event_id) || { going: 0, interested: 0 }
      if (participant.status === 'going') current.going += 1
      if (participant.status === 'interested') current.interested += 1
      if (participant.user_id === auth.profile?.id) current.mine = participant.status as Event['my_status']
      participantsByEvent.set(participant.event_id, current)
    }

    events.value = (eventResult.data || []).map(event => {
      const participantCounts = participantsByEvent.get(event.id)
      return {
        ...event,
        going_count: participantCounts?.going || 0,
        interested_count: participantCounts?.interested || 0,
        my_status: participantCounts?.mine
      }
    }) as Event[]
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
    if (!auth.profile) throw new Error('You must be signed in to create an event.')

    const newEvent: Event = {
      id: `evt-${Date.now()}`,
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
        cover_url: newEvent.cover_url,
        event_type: payload.eventType,
        location_name: payload.locationName,
        location_address: payload.locationAddress,
        start_time: payload.startTime,
        end_time: payload.endTime,
        created_by: auth.profile.id,
        is_spontaneous_plan: payload.isSpontaneousPlan || false
      }).select('*, creator:profiles(*)').single()
      if (error) throw error
      Object.assign(newEvent, data)

      const { error: rsvpError } = await supabase.from('event_participants').upsert({
        event_id: newEvent.id,
        user_id: auth.profile.id,
        status: 'going'
      }, { onConflict: 'event_id,user_id' })
      if (rsvpError) {
        await fetchEvents()
        throw rsvpError
      }
    }

    events.value.unshift(newEvent)
    return newEvent
  }

  async function setRsvp(eventId: string, status: 'going' | 'interested' | 'not_going') {
    const auth = useAuthStore()
    const event = events.value.find(item => item.id === eventId)
    if (!event) return
    if (isSupabaseConfigured && !auth.profile) throw new Error('You must be signed in to RSVP.')

    const previousStatus = event.my_status
    const previousCounts = { going: event.going_count, interested: event.interested_count }
    if (previousStatus === 'going') event.going_count = Math.max(0, event.going_count - 1)
    if (previousStatus === 'interested') event.interested_count = Math.max(0, event.interested_count - 1)
    if (status === 'going') event.going_count += 1
    if (status === 'interested') event.interested_count += 1
    event.my_status = status

    if (isSupabaseConfigured && auth.profile) {
      const { error } = await supabase.from('event_participants').upsert({
        event_id: eventId,
        user_id: auth.profile.id,
        status
      }, { onConflict: 'event_id,user_id' })
      if (error) {
        event.my_status = previousStatus
        event.going_count = previousCounts.going
        event.interested_count = previousCounts.interested
        throw error
      }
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
