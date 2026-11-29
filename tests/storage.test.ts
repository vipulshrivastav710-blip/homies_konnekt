import { describe, it, expect } from 'vitest'
import { validateFile, sanitizeFilename } from '../src/lib/storage'

describe('Storage & Media Validation Tests', () => {
  it('rejects files exceeding maximum allowed size limit', () => {
    // Fake 30MB file
    const oversizedFile = new File(['x'.repeat(1024)], 'huge_video.mp4', {
      type: 'video/mp4'
    })
    Object.defineProperty(oversizedFile, 'size', { value: 35 * 1024 * 1024 })

    const result = validateFile(oversizedFile, { maxSizeMB: 25 })
    expect(result.valid).toBe(false)
    expect(result.error).toMatch(/exceeds the limit of 25MB/i)
  })

  it('rejects forbidden executable and script mime types', () => {
    const maliciousFile = new File(['malicious script'], 'payload.exe', {
      type: 'application/x-msdownload'
    })

    const result = validateFile(maliciousFile)
    expect(result.valid).toBe(false)
    expect(result.error).toMatch(/unsupported file type/i)
  })

  it('accepts legitimate JPEG, PNG, and MP4 media files', () => {
    const goodImage = new File(['valid image bytes'], 'party.jpg', {
      type: 'image/jpeg'
    })
    Object.defineProperty(goodImage, 'size', { value: 2 * 1024 * 1024 })

    const result = validateFile(goodImage)
    expect(result.valid).toBe(true)
    expect(result.error).toBeUndefined()
  })

  it('generates sanitized randomized filenames to prevent directory traversal', () => {
    const maliciousName = '../../../etc/passwd.jpg'
    const cleanName = sanitizeFilename(maliciousName)

    expect(cleanName).not.toContain('..')
    expect(cleanName).not.toContain('/')
    expect(cleanName).toMatch(/\.jpg$/)
  })
})
