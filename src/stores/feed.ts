import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_POSTS, SEED_STORIES } from '../lib/mockData'
import type { Comment, Post, Story } from '../types'
import { useAuthStore } from './auth'

export const useFeedStore = defineStore('feed', () => {
  const usePreviewData = import.meta.env.DEV && !isSupabaseConfigured
  const posts = ref<Post[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_POSTS)) : [])
  const stories = ref<Story[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_STORIES)) : [])
  const savedPostIds = ref<string[]>(usePreviewData ? ['post-1'] : [])
  const activeStoryIndex = ref<number | null>(null)
  const isSubmitting = ref(false)
  const feedFilter = ref<'circle' | 'trending' | 'saved'>('circle')

  async function fetchFeed() {
    if (!isSupabaseConfigured) return
    const auth = useAuthStore()
    if (!auth.profile) {
      posts.value = []
      stories.value = []
      savedPostIds.value = []
      return
    }

    const [postResult, storyResult, likeResult, savedResult] = await Promise.all([
      supabase
        .from('posts')
        .select(`
          *,
          author:profiles(*)
        `)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('stories')
        .select(`
          *,
          author:profiles(*)
        `)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false }),
      supabase.from('post_likes').select('post_id').eq('user_id', auth.profile.id),
      supabase.from('saved_posts').select('post_id').eq('user_id', auth.profile.id)
    ])
    const failedResult = [postResult, storyResult, likeResult, savedResult].find(result => result.error)
    if (failedResult?.error) throw failedResult.error

    const likedPostIds = new Set((likeResult.data || []).map(row => row.post_id))
    const savedIds = (savedResult.data || []).map(row => row.post_id)
    const savedSet = new Set(savedIds)
    posts.value = (postResult.data || []).map(post => ({
      ...post,
      has_liked: likedPostIds.has(post.id),
      is_saved: savedSet.has(post.id)
    })) as Post[]
    stories.value = (storyResult.data || []) as Story[]
    savedPostIds.value = savedIds
  }

  function requireProfile() {
    const auth = useAuthStore()
    if (!auth.profile) throw new Error('You must be signed in to continue.')
    return auth.profile
  }

  function restorePost(postId: string, previous: Post) {
    const index = posts.value.findIndex(post => post.id === postId)
    if (index !== -1) posts.value[index] = previous
  }

  function snapshotPost(post: Post): Post {
    return { ...post }
  }

  async function fetchComments(postId: string): Promise<Comment[]> {
    if (!isSupabaseConfigured) return []
    const { data, error } = await supabase
      .from('comments')
      .select('*, author:profiles(*)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data || []) as Comment[]
  }

  async function toggleLike(postId: string) {
    const target = posts.value.find(post => post.id === postId)
    if (!target) return
    const profile = isSupabaseConfigured ? requireProfile() : undefined
    const previous = snapshotPost(target)
    target.has_liked = !target.has_liked
    target.likes_count = Math.max(0, target.likes_count + (target.has_liked ? 1 : -1))

    if (!isSupabaseConfigured || !profile) return
    try {
      const result = target.has_liked
        ? await supabase.from('post_likes').insert({ post_id: postId, user_id: profile.id })
        : await supabase.from('post_likes').delete().match({ post_id: postId, user_id: profile.id })
      if (result.error) throw result.error
    } catch (error) {
      restorePost(postId, previous)
      throw error
    }
  }

  async function createPost(payload: {
    content: string
    mediaUrls?: string[]
    mediaType?: 'text' | 'image' | 'video' | 'mixed'
    visibility?: 'circle' | 'public' | 'private'
    locationTag?: string
  }) {
    const auth = useAuthStore()
    if (!auth.profile) throw new Error('Must be logged in to create post')

    isSubmitting.value = true
    const tempId = 'post-' + Date.now()
    const newPost: Post = {
      id: tempId,
      author_id: auth.profile.id,
      author: auth.profile,
      content: payload.content,
      media_urls: payload.mediaUrls || [],
      media_type: payload.mediaType || (payload.mediaUrls?.length ? 'image' : 'text'),
      likes_count: 0,
      comments_count: 0,
      shares_count: 0,
      visibility: payload.visibility || 'circle',
      is_pinned: false,
      location_tag: payload.locationTag,
      created_at: new Date().toISOString(),
      has_liked: false,
      is_saved: false
    }

    // Optimistic UI insertion
    posts.value.unshift(newPost)

    try {
      if (isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('posts')
          .insert({
            author_id: auth.profile.id,
            content: payload.content,
            media_urls: payload.mediaUrls || [],
            media_type: newPost.media_type,
            visibility: newPost.visibility,
            location_tag: payload.locationTag
          })
          .select(`*, author:profiles(*)`)
          .single()

        if (error) throw error
        if (data) {
          // Replace optimistic post with confirmed DB record
          const idx = posts.value.findIndex(p => p.id === tempId)
          if (idx !== -1) {
            posts.value[idx] = data
          }
        }
      }
      return newPost
    } catch (err) {
      // Rollback on failure
      posts.value = posts.value.filter(p => p.id !== tempId)
      throw err
    } finally {
      isSubmitting.value = false
    }
  }

  async function toggleBookmark(postId: string) {
    const target = posts.value.find(p => p.id === postId)
    if (!target) return
    const profile = isSupabaseConfigured ? requireProfile() : undefined
    const previous = snapshotPost(target)
    const previousIds = [...savedPostIds.value]
    target.is_saved = !target.is_saved
    if (target.is_saved) {
      if (!savedPostIds.value.includes(postId)) savedPostIds.value.push(postId)
    } else {
      savedPostIds.value = savedPostIds.value.filter(id => id !== postId)
    }

    if (isSupabaseConfigured && profile) {
      try {
        if (target.is_saved) {
          const { error } = await supabase.from('saved_posts').insert({ post_id: postId, user_id: profile.id })
          if (error) throw error
        } else {
          const { error } = await supabase.from('saved_posts').delete().match({ post_id: postId, user_id: profile.id })
          if (error) throw error
        }
      } catch (error) {
        restorePost(postId, previous)
        savedPostIds.value = previousIds
        throw error
      }
    }
  }

  async function addComment(postId: string, content: string, parentId?: string): Promise<Comment> {
    const profile = requireProfile()
    const target = posts.value.find(p => p.id === postId)
    if (target) target.comments_count += 1

    const comment: Comment = {
      id: `comment-${Date.now()}`,
      post_id: postId,
      author_id: profile.id,
      author: profile,
      parent_id: parentId,
      content,
      likes_count: 0,
      created_at: new Date().toISOString()
    }

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.from('comments').insert({
          post_id: postId,
          author_id: profile.id,
          content,
          parent_id: parentId || null
        }).select('*, author:profiles(*)').single()
        if (error) throw error
        if (data) return data as Comment
      } catch (err) {
        if (target) target.comments_count = Math.max(0, target.comments_count - 1)
        throw err
      }
    }
    return comment
  }

  async function deletePost(postId: string) {
    if (isSupabaseConfigured) requireProfile()
    const previousPosts = [...posts.value]
    posts.value = posts.value.filter(p => p.id !== postId)

    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('posts').delete().eq('id', postId)
        if (error) throw error
      } catch (err) {
        posts.value = previousPosts
        throw err
      }
    }
  }

  async function createStory(mediaUrl: string, caption?: string) {
    const profile = requireProfile()

    const newStory: Story = {
      id: 'story-' + Date.now(),
      author_id: profile.id,
      author: profile,
      media_url: mediaUrl,
      media_type: 'image',
      caption,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
      views_count: 0
    }

    stories.value.unshift(newStory)

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.from('stories').insert({
          author_id: profile.id,
          media_url: mediaUrl,
          caption
        }).select('*, author:profiles(*)').single()

        if (error) throw error
        if (data) {
          Object.assign(newStory, data)
        }
      } catch (err) {
        stories.value = stories.value.filter(story => story.id !== newStory.id)
        throw err
      }
    }
  }

  return {
    posts,
    stories,
    savedPostIds,
    activeStoryIndex,
    isSubmitting,
    feedFilter,
    fetchFeed,
    fetchComments,
    createPost,
    toggleLike,
    toggleBookmark,
    addComment,
    deletePost,
    createStory
  }
})
