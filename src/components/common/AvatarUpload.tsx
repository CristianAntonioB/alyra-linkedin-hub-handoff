// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useCallback } from 'react'
import { Camera, Loader2, X, ZoomIn, ZoomOut } from 'lucide-react'
import Cropper, { type Point, type Area } from 'react-easy-crop'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { getCroppedImg } from '@/lib/cropImage'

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

  // Crop modal state
  const [cropModalOpen, setCropModalOpen] = useState(false)
  const [imageToCrop, setImageToCrop] = useState<string | null>(null)
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)

  const displayUrl = previewUrl || currentUrl
  const initials = getInitials(name || 'U')

  const onCropComplete = useCallback((_croppedArea: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels)
  }, [])

  const handleFileSelect = (file: File) => {
    setError(null)

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.')
      return
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError('Image must be under 5 MB.')
      return
    }

    // Open crop modal instead of uploading directly
    const objectUrl = URL.createObjectURL(file)
    setImageToCrop(objectUrl)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    setCropModalOpen(true)
  }

  const handleCropSave = async () => {
    if (!imageToCrop || !croppedAreaPixels) return

    setUploading(true)
    setCropModalOpen(false)

    try {
      const croppedBlob = await getCroppedImg(imageToCrop, croppedAreaPixels)

      // Show preview of cropped image
      const croppedPreview = URL.createObjectURL(croppedBlob)
      setPreviewUrl(croppedPreview)

      // Upload cropped blob (always JPEG from canvas)
      const filePath = `${userId}/avatar.jpg`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, croppedBlob, {
          upsert: true,
          contentType: 'image/jpeg',
        })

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
      if (imageToCrop) URL.revokeObjectURL(imageToCrop)
      setImageToCrop(null)
    }
  }

  const handleCropCancel = () => {
    setCropModalOpen(false)
    if (imageToCrop) URL.revokeObjectURL(imageToCrop)
    setImageToCrop(null)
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

      {/* Crop Modal */}
      {cropModalOpen && imageToCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={handleCropCancel}
          />

          {/* Dialog */}
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Crop Profile Photo
            </h3>

            {/* Cropper container */}
            <div className="relative w-full h-64 bg-gray-900 rounded-lg">
              <Cropper
                image={imageToCrop}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>

            {/* Zoom slider */}
            <div className="flex items-center gap-3 mt-4">
              <ZoomOut className="h-4 w-4 text-gray-400 shrink-0" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-primary-600
                  [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-webkit-slider-thumb]:shadow-sm
                  [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4
                  [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-primary-600
                  [&::-moz-range-thumb]:border-0
                  [&::-moz-range-thumb]:cursor-pointer"
              />
              <ZoomIn className="h-4 w-4 text-gray-400 shrink-0" />
            </div>

            {/* Action buttons */}
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={handleCropCancel}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCropSave}
                className="px-4 py-2 rounded-md text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
