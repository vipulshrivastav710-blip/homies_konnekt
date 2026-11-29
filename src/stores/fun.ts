import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_POLLS, SEED_CHALLENGES, SEED_ANNOUNCEMENTS } from '../lib/mockData'
import type { Poll, Challenge, Announcement } from '../types'
import { useAuthStore } from './auth'

export const useFunStore = defineStore('fun', () => {
  const usePreviewData = import.meta.env.DEV && !isSupabaseConfigured
  const polls = ref<Poll[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_POLLS)) : [])
  const challenges = ref<Challenge[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_CHALLENGES)) : [])
  const announcements = ref<Announcement[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_ANNOUNCEMENTS)) : [])

  async function fetchFunData() {
    if (!isSupabaseConfigured) return
    const auth = useAuthStore()
    if (!auth.profile) {
      polls.value = []
      challenges.value = []
      announcements.value = []
      return
    }
    const [pollResult, voteResult, challengeResult, participantResult, participantCountResult, announcementResult] = await Promise.all([
      supabase.from('polls').select('*, creator:profiles(*), options:poll_options(*)').order('created_at', { ascending: false }),
      supabase.from('poll_votes').select('poll_id, option_id').eq('user_id', auth.profile?.id || ''),
      supabase.from('challenges').select('*, creator:profiles(*)').order('created_at', { ascending: false }),
      supabase.from('challenge_participants').select('challenge_id, user_id, status, submission_url').eq('user_id', auth.profile?.id || ''),
      supabase.from('challenge_participants').select('challenge_id'),
      supabase.from('announcements').select('*, creator:profiles(*)').order('is_pinned', { ascending: false }).order('created_at', { ascending: false })
    ])
    const failedResult = [pollResult, voteResult, challengeResult, participantResult, participantCountResult, announcementResult]
      .find(result => result.error)
    if (failedResult?.error) throw failedResult.error

    const voteByPoll = new Map((voteResult.data || []).map(vote => [vote.poll_id, vote.option_id]))
    polls.value = (pollResult.data || []).map(poll => {
      const votedOptionId = voteByPoll.get(poll.id)
      const options: Poll['options'] = (poll.options || []).map((option: Poll['options'][number]) => ({
        ...option,
        has_voted: option.id === votedOptionId
      }))
      return {
        ...poll,
        options,
        user_voted_option_id: votedOptionId,
        total_votes: options.reduce((total: number, option: Poll['options'][number]) => total + option.votes_count, 0)
      }
    }) as Poll[]

    const mySubmissionByChallenge = new Map(
      (participantResult.data || []).map(participant => [
        participant.challenge_id,
        { status: participant.status, submission_url: participant.submission_url || undefined }
      ])
    )
    const participantCounts = new Map<string, number>()
    for (const participant of participantCountResult.data || []) {
      participantCounts.set(participant.challenge_id, (participantCounts.get(participant.challenge_id) || 0) + 1)
    }
    challenges.value = (challengeResult.data || []).map(challenge => ({
      ...challenge,
      participants_count: participantCounts.get(challenge.id) || 0,
      my_submission: mySubmissionByChallenge.get(challenge.id)
    })) as Challenge[]
    announcements.value = (announcementResult.data || []) as Announcement[]
  }

  async function votePoll(pollId: string, optionId: string) {
    const auth = useAuthStore()
    const poll = polls.value.find(item => item.id === pollId)
    if (!poll) return
    if (poll.user_voted_option_id === optionId) return
    if (isSupabaseConfigured && !auth.profile) throw new Error('You must be signed in to vote.')

    const previousOptionId = poll.user_voted_option_id
    const previousTotal = poll.total_votes
    const previousCounts = new Map(poll.options.map(option => [option.id, option.votes_count]))
    const nextOption = poll.options.find(option => option.id === optionId)
    if (!nextOption) throw new Error('That poll option is no longer available.')

    if (previousOptionId) {
      const previousOption = poll.options.find(option => option.id === previousOptionId)
      if (previousOption) {
        previousOption.votes_count = Math.max(0, previousOption.votes_count - 1)
        previousOption.has_voted = false
      }
    } else {
      poll.total_votes += 1
    }
    nextOption.votes_count += 1
    nextOption.has_voted = true
    poll.user_voted_option_id = optionId

    if (isSupabaseConfigured && auth.profile) {
      const { error } = await supabase.from('poll_votes').upsert({
        poll_id: pollId,
        option_id: optionId,
        user_id: auth.profile.id
      }, { onConflict: 'poll_id,user_id' })
      if (error) {
        poll.user_voted_option_id = previousOptionId
        poll.total_votes = previousTotal
        for (const option of poll.options) {
          option.votes_count = previousCounts.get(option.id) || 0
          option.has_voted = option.id === previousOptionId
        }
        throw error
      }
    }
  }

  async function createPoll(question: string, optionsList: string[]) {
    const auth = useAuthStore()
    if (!auth.profile) throw new Error('You must be signed in to create a poll.')
    const cleanOptions = optionsList.map(option => option.trim()).filter(Boolean)
    const cleanQuestion = question.trim()
    if (!cleanQuestion || cleanOptions.length < 2 || cleanOptions.length > 10) {
      throw new Error('A poll needs a question and between 2 and 10 non-empty options.')
    }

    if (isSupabaseConfigured) {
      const { data: pollId, error } = await supabase.rpc('create_community_poll', {
        poll_question: cleanQuestion,
        option_texts: cleanOptions
      })
      if (error) throw error
      await fetchFunData()
      return polls.value.find(poll => poll.id === pollId)
    }

    const pollId = `poll-${Date.now()}`
    const newPoll: Poll = {
      id: pollId,
      question: cleanQuestion,
      created_by: auth.profile.id,
      creator: auth.profile,
      is_closed: false,
      created_at: new Date().toISOString(),
      total_votes: 0,
      options: cleanOptions.map((option, index) => ({
        id: `opt-${pollId}-${index}`,
        poll_id: pollId,
        option_text: option,
        votes_count: 0,
        has_voted: false
      }))
    }
    polls.value.unshift(newPoll)
    return newPoll
  }

  async function joinChallenge(challengeId: string) {
    const auth = useAuthStore()
    const challenge = challenges.value.find(item => item.id === challengeId)
    if (!challenge || challenge.my_submission) return
    if (isSupabaseConfigured && !auth.profile) throw new Error('You must be signed in to join a challenge.')

    challenge.my_submission = { status: 'submitted' }
    challenge.participants_count += 1
    if (isSupabaseConfigured && auth.profile) {
      const { error } = await supabase.from('challenge_participants').insert({
        challenge_id: challengeId,
        user_id: auth.profile.id,
        status: 'submitted'
      })
      if (error) {
        challenge.my_submission = undefined
        challenge.participants_count = Math.max(0, challenge.participants_count - 1)
        throw error
      }
    }
  }

  return {
    polls,
    challenges,
    announcements,
    fetchFunData,
    votePoll,
    createPoll,
    joinChallenge
  }
})
