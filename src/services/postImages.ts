// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { supabase } from '@/lib/supabase'

const BUCKET = 'post-images'

export async function uploadPostImage(file: File, userId: string): Promise<string> {
  const safeName = file.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-.]/g, '')
  const filePath = `${userId}/${Date.now()}-${safeName}`

  const { error } = await Promise.race([
    supabase.storage.from(BUCKET).upload(filePath, file),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Image upload timed out — please check your connection and try again.')), 30_000)
    ),
  ])

  if (error) throw error
  return filePath
}

export async function getPostImageUrl(filePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 3600)

  if (error) throw error
  return data.signedUrl
}

export interface ImageUrlResult {
  url: string | null
  /** True when image_path is set but the signed URL could not be generated */
  urlFailed: boolean
  error: string | null
}

export async function resolvePostImageUrl(filePath: string | null): Promise<ImageUrlResult> {
  if (!filePath) return { url: null, urlFailed: false, error: null }

  try {
    const url = await getPostImageUrl(filePath)
    return { url, urlFailed: false, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load image preview'
    console.warn('Image URL resolution failed for', filePath, ':', message)
    return { url: null, urlFailed: true, error: message }
  }
}

export async function copyPostImage(
  sourcePath: string,
  userId: string
): Promise<string> {
  const sourceFileName = sourcePath.replace(/^[^/]+\/\d+-/, '')
  const destPath = `${userId}/${Date.now()}-copy-${sourceFileName}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .copy(sourcePath, destPath)

  if (error) {
    throw new Error(`Failed to copy image: ${error.message}`)
  }

  return destPath
}

export async function deletePostImage(filePath: string): Promise<void> {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([filePath])

  if (error) {
    console.error('Failed to delete post image from storage:', error)
  }
}
