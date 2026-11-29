import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_POSTS, SEED_STORIES } from '../lib/mockData'
import { Post, Story, Comment } from '../types'
import { useAuthStore } from './auth'

export const useFeedStore = defineStore('feed', () => {
  const posts = ref<Post[]>(JSON.parse(JSON.stringify(SEED_POSTS)))
  const stories = ref<Story[]>(JSON.parse(JSON.stringify(SEED_STORIES)))
  const savedPostIds = ref<string[]>(['post-1'])
  const activeStoryIndex = ref<number | null>(null)
  const isSubmitting = ref(false)
  const feedFilter = ref<'circle' | 'trending' | 'saved'>('circle')

  async function fetchFeed() {
    if (!isSupabaseConfigured) return

    try {
      const { data: dbPosts, error } = await supabase
        .from('posts')
        .select(`
          *,
          author:profiles(*)
        `)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })

      if (!error && dbPosts && dbPosts.length > 0) {
        posts.value = dbPosts
      }

      // Fetch active stories (within 24 hrs)
      const { data: dbStories, error: storyErr } = await supabase
        .from('stories')
        .select(`
          *,
          author:profiles(*)
        `)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })

      if (!storyErr && dbStories && dbStories.length > 0) {
        stories.value = dbStories
      }
    } catch (err) {
      console.warn('Feed fetch error:', err)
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
    try {
      const newPost: Post = {
        id: 'post-' + Date.now(),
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
        if (data) posts.value.unshift(data)
      } else {
        posts.value.unshift(newPost)
      }
      return newPost
    } finally {
      isSubmitting.value = false
    }
  }

  async function toggleLike(postId: string) {
    const auth = useAuthStore()
    const target = posts.value.find(p => p.id === postId)
    if (!target) return

    target.has_liked = !target.has_liked
    target.likes_count += target.has_liked ? 1 : -1

    if (isSupabaseConfigured && auth.profile) {
      if (target.has_liked) {
        await supabase.from('post_likes').insert({ post_id: postId, user_id: auth.profile.id })
      } else {
        await supabase.from('post_likes').delete().match({ post_id: postId, user_id: auth.profile.id })
      }
    }
  }

  async function toggleBookmark(postId: string) {
    const target = posts.value.find(p => p.id === postId)
    if (!target) return

    target.is_saved = !target.is_saved
    if (target.is_saved) {
      if (!savedPostIds.value.includes(postId)) savedPostIds.value.push(postId)
    } else {
      savedPostIds.value = savedPostIds.value.filter(id => id !== postId)
    }
  }

  async function addComment(postId: string, content: string, parentId?: string) {
    const auth = useAuthStore()
    if (!auth.profile) return

    const target = posts.value.find(p => p.id === postId)
    if (target) {
      target.comments_count += 1
    }

    if (isSupabaseConfigured) {
      await supabase.from('comments').insert({
        post_id: postId,
        author_id: auth.profile.id,
        content,
        parent_id: parentId || null
      })
    }
  }

  async function deletePost(postId: string) {
    posts.value = posts.value.filter(p => p.id !== postId)
    if (isSupabaseConfigured) {
      await supabase.from('posts').delete().eq('id', postId)
    }
  }

  async function createStory(mediaUrl: string, caption?: string) {
    const auth = useAuthStore()
    if (!auth.profile) return

    const newStory: Story = {
      id: 'story-' + Date.now(),
      author_id: auth.profile.id,
      author: auth.profile,
      media_url: mediaUrl,
      media_type: 'image',
      caption,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
      views_count: 0
    }

    if (isSupabaseConfigured) {
      const { data } = await supabase.from('stories').insert({
        author_id: auth.profile.id,
        media_url: mediaUrl,
        caption
      }).select().single()

      if (data) stories.value.unshift({ ...newStory, id: data.id })
    } else {
      stories.value.unshift(newStory)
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
    createPost,
    toggleLike,
    toggleBookmark,
    addComment,
    deletePost,
    createStory
  }
})
