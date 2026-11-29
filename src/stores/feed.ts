import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_POSTS, SEED_STORIES } from '../lib/mockData'
import { Post, Story } from '../types'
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

  async function toggleLike(postId: string) {
    const auth = useAuthStore()
    const target = posts.value.find(p => p.id === postId)
    if (!target) return

    // Save previous state for rollback
    const previousHasLiked = target.has_liked
    const previousCount = target.likes_count

    // Optimistic mutation
    target.has_liked = !target.has_liked
    target.likes_count += target.has_liked ? 1 : -1

    if (isSupabaseConfigured && auth.profile) {
      try {
        if (target.has_liked) {
          const { error } = await supabase
            .from('post_likes')
            .insert({ post_id: postId, user_id: auth.profile.id })
          if (error) throw error
        } else {
          const { error } = await supabase
            .from('post_likes')
            .delete()
            .match({ post_id: postId, user_id: auth.profile.id })
          if (error) throw error
        }
      } catch (err) {
        // Rollback
        target.has_liked = previousHasLiked
        target.likes_count = previousCount
        console.error('Like toggle failed, rolled back:', err)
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

    const auth = useAuthStore()
    if (isSupabaseConfigured && auth.profile) {
      try {
        if (target.is_saved) {
          await supabase.from('saved_posts').insert({ post_id: postId, user_id: auth.profile.id })
        } else {
          await supabase.from('saved_posts').delete().match({ post_id: postId, user_id: auth.profile.id })
        }
      } catch (e) {
        console.warn('Bookmark sync error:', e)
      }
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
      try {
        const { error } = await supabase.from('comments').insert({
          post_id: postId,
          author_id: auth.profile.id,
          content,
          parent_id: parentId || null
        })
        if (error) throw error
      } catch (err) {
        if (target) target.comments_count = Math.max(0, target.comments_count - 1)
        console.error('Comment insertion failed, rolled back:', err)
      }
    }
  }

  async function deletePost(postId: string) {
    const previousPosts = [...posts.value]
    posts.value = posts.value.filter(p => p.id !== postId)

    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('posts').delete().eq('id', postId)
        if (error) throw error
      } catch (err) {
        posts.value = previousPosts
        console.error('Delete post failed, rolled back:', err)
      }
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

    stories.value.unshift(newStory)

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.from('stories').insert({
          author_id: auth.profile.id,
          media_url: mediaUrl,
          caption
        }).select().single()

        if (error) throw error
        if (data) {
          newStory.id = data.id
        }
      } catch (err) {
        stories.value = stories.value.filter(s => s.id !== newStory.id)
        console.error('Story creation failed, rolled back:', err)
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
    createPost,
    toggleLike,
    toggleBookmark,
    addComment,
    deletePost,
    createStory
  }
})
