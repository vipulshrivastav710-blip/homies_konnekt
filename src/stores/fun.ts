import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_POLLS, SEED_CHALLENGES, SEED_ANNOUNCEMENTS } from '../lib/mockData'
import { Poll, Challenge, Announcement } from '../types'
import { useAuthStore } from './auth'

export const useFunStore = defineStore('fun', () => {
  const polls = ref<Poll[]>(JSON.parse(JSON.stringify(SEED_POLLS)))
  const challenges = ref<Challenge[]>(JSON.parse(JSON.stringify(SEED_CHALLENGES)))
  const announcements = ref<Announcement[]>(JSON.parse(JSON.stringify(SEED_ANNOUNCEMENTS)))

  async function votePoll(pollId: string, optionId: string) {
    const auth = useAuthStore()
    const targetPoll = polls.value.find(p => p.id === pollId)
    if (!targetPoll) return

    // If already voted for this option, skip
    if (targetPoll.user_voted_option_id === optionId) return

    // Decrement previous if any
    if (targetPoll.user_voted_option_id) {
      const prevOpt = targetPoll.options.find(o => o.id === targetPoll.user_voted_option_id)
      if (prevOpt) {
        prevOpt.votes_count = Math.max(0, prevOpt.votes_count - 1)
        prevOpt.has_voted = false
      }
    } else {
      targetPoll.total_votes += 1
    }

    // Increment new option
    const newOpt = targetPoll.options.find(o => o.id === optionId)
    if (newOpt) {
      newOpt.votes_count += 1
      newOpt.has_voted = true
      targetPoll.user_voted_option_id = optionId
    }

    if (isSupabaseConfigured && auth.profile) {
      await supabase.from('poll_votes').upsert({
        poll_id: pollId,
        option_id: optionId,
        user_id: auth.profile.id
      }, { onConflict: 'poll_id,user_id' })
    }
  }

  async function createPoll(question: string, optionsList: string[]) {
    const auth = useAuthStore()
    if (!auth.profile) return

    const pollId = 'poll-' + Date.now()
    const newPoll: Poll = {
      id: pollId,
      question,
      created_by: auth.profile.id,
      creator: auth.profile,
      is_closed: false,
      created_at: new Date().toISOString(),
      total_votes: 0,
      options: optionsList.filter(o => o.trim()).map((opt, idx) => ({
        id: 'opt-' + pollId + '-' + idx,
        poll_id: pollId,
        option_text: opt.trim(),
        votes_count: 0,
        has_voted: false
      }))
    }

    polls.value.unshift(newPoll)
    return newPoll
  }

  async function joinChallenge(challengeId: string) {
    const target = challenges.value.find(c => c.id === challengeId)
    if (!target) return

    if (!target.my_submission) {
      target.my_submission = { status: 'submitted' }
      target.participants_count += 1
    }
  }

  return {
    polls,
    challenges,
    announcements,
    votePoll,
    createPoll,
    joinChallenge
  }
})
