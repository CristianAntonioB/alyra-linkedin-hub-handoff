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

export async function deletePostImage(filePath: string): Promise<void> {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([filePath])

  if (error) {
    console.error('Failed to delete post image from storage:', error)
  }
}
