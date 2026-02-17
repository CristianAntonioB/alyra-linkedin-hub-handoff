import { useState, useRef } from 'react'
import { Camera, Loader2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'

interface AvatarUploadProps {
  userId: string
  currentUrl: string | null
  name: string
  size?: 'md' | 'lg' | 'xl'
  onUploaded: (url: string) => void
  className?: string
}

const sizeClasses = {
  md: 'h-20 w-20 text-xl',
  lg: 'h-24 w-24 text-2xl',
  xl: 'h-32 w-32 text-3xl',
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

function getInitials(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)/g, '').trim()
  const parts = cleaned.split(' ')
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return cleaned.substring(0, 2).toUpperCase()
}

export function AvatarUpload({
  userId,
  currentUrl,
  name,
  size = 'lg',
  onUploaded,
  className = '',
}: AvatarUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const displayUrl = previewUrl || currentUrl
  const initials = getInitials(name || 'U')

  const handleFileSelect = async (file: File) => {
    setError(null)

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.')
      return
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError('Image must be under 5 MB.')
      return
    }

    // Show client-side preview
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)

    // Upload to Supabase Storage
    setUploading(true)
    try {
      const ext = file.name.split('.').pop() || 'jpg'
      const filePath = `${userId}/avatar.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true })

      if (uploadError) {
        setError(`Upload failed: ${uploadError.message}`)
        setPreviewUrl(null)
        return
      }

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      // Append cache-buster to avoid stale browser cache
      const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`

      // Update profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId)

      if (updateError) {
        setError(`Profile update failed: ${updateError.message}`)
        return
      }

      onUploaded(publicUrl)
    } catch (err) {
      setError(`Upload failed: ${err instanceof Error ? err.message : 'Unknown error'}`)
      setPreviewUrl(null)
    } finally {
      setUploading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
    // Reset input so the same file can be re-selected
    e.target.value = ''
  }

  const handleClick = () => {
    if (!uploading) inputRef.current?.click()
  }

  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <button
        type="button"
        onClick={handleClick}
        disabled={uploading}
        className={cn(
          'relative rounded-full overflow-hidden group focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all duration-200',
          sizeClasses[size],
          uploading && 'cursor-wait'
        )}
      >
        {displayUrl ? (
          <img
            src={displayUrl}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-primary-100 text-primary-700 flex items-center justify-center font-semibold">
            {initials}
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {uploading ? (
            <Loader2 className="h-6 w-6 text-white animate-spin" />
          ) : (
            <Camera className="h-6 w-6 text-white" />
          )}
        </div>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="hidden"
      />

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-red-600 max-w-[200px] text-center">
          <X className="h-3 w-3 shrink-0" />
          {error}
        </div>
      )}
    </div>
  )
}
