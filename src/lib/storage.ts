import { supabase, isSupabaseConfigured } from './supabase'

export interface FileValidationOptions {
  maxSizeMB?: number
  allowedMimeTypes?: string[]
}

const DEFAULT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const DEFAULT_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm']

export function validateFile(file: File, options?: FileValidationOptions): { valid: boolean; error?: string } {
  const maxBytes = (options?.maxSizeMB || 10) * 1024 * 1024
  const allowed = options?.allowedMimeTypes || [...DEFAULT_IMAGE_TYPES, ...DEFAULT_VIDEO_TYPES]

  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File size exceeds the limit of ${options?.maxSizeMB || 10}MB (Current size: ${(file.size / (1024 * 1024)).toFixed(1)}MB).`
    }
  }

  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported file type (${file.type}). Allowed formats: JPG, PNG, WEBP, GIF, MP4.`
    }
  }

  return { valid: true }
}

export function sanitizeFilename(originalName: string): string {
  const ext = originalName.split('.').pop()?.toLowerCase() || 'jpg'
  const uniqueId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 10)
  return `${Date.now()}-${uniqueId}.${ext}`
}

export async function uploadMedia(
  bucket: 'avatars' | 'post-media' | 'stories' | 'memories' | 'chat-media',
  userId: string,
  file: File,
  folderPrefix?: string
): Promise<{ url: string; path?: string; error?: string }> {
  if (bucket === 'chat-media' && !folderPrefix) {
    return { url: '', error: 'A conversation ID is required for private chat uploads.' }
  }

  // Validate file
  const validation = validateFile(file, {
    maxSizeMB: bucket === 'avatars' ? 5 : 25
  })

  if (!validation.valid) {
    return { url: '', error: validation.error }
  }

  if (!isSupabaseConfigured) {
    // In dev preview mode, return a local Object URL
    const objectUrl = URL.createObjectURL(file)
    return { url: objectUrl }
  }

  try {
    const filename = sanitizeFilename(file.name)
    const filePath = folderPrefix 
      ? `${folderPrefix}/${filename}` 
      : `${userId}/${filename}`

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (uploadError) throw uploadError

    if (bucket === 'chat-media') {
      const { data: signedData, error: signError } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, 60 * 15)

      if (signError) throw signError
      return { url: signedData.signedUrl, path: filePath }
    } else {
      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath)

      return { url: data.publicUrl }
    }
  } catch (err: any) {
    console.error(`[Upload Error] Bucket: ${bucket}:`, err)
    return { url: '', error: err.message || 'File upload failed' }
  }
}
