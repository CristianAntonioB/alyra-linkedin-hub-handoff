import { useState, useRef, useCallback } from 'react'
import { Palette, Upload, Trash2, Loader2, CheckCircle2, AlertCircle, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import Cropper, { type Point, type Area } from 'react-easy-crop'
import { cn, cardBase } from '@/lib/utils'
import { getCroppedImg } from '@/lib/cropImage'
import { uploadBrandingLogo, deleteBrandingLogo } from '@/services/brandingService'
import { BRANDING_DEFAULTS } from '@/contexts/brandingTypes'

interface BrandingSettingsProps {
  saving: boolean
  message: { type: 'success' | 'error'; text: string } | null
  appName: string
  tagline: string
  footerText: string
  logoUrl: string | null
  onAppNameChange: (value: string) => void
  onTaglineChange: (value: string) => void
  onFooterTextChange: (value: string) => void
  onLogoUploaded: (url: string) => void
  onLogoRemoved: () => void
  onSave: () => void
  onReset: () => void
  canSave: boolean
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export function BrandingSettings({
  saving,
  message,
  appName,
  tagline,
  footerText,
  logoUrl,
  onAppNameChange,
  onTaglineChange,
  onFooterTextChange,
  onLogoUploaded,
  onLogoRemoved,
  onSave,
  onReset,
  canSave,
}: BrandingSettingsProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  // Crop modal state
  const [cropModalOpen, setCropModalOpen] = useState(false)
  const [imageToCrop, setImageToCrop] = useState<string | null>(null)
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)

  const onCropComplete = useCallback((_croppedArea: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels)
  }, [])

  const handleFileSelect = (file: File) => {
    setUploadError(null)

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setUploadError('Please select a JPEG, PNG, or WebP image.')
      return
    }

    if (file.size > MAX_SIZE_BYTES) {
      setUploadError('Image must be under 5 MB.')
      return
    }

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
      const publicUrl = await uploadBrandingLogo(croppedBlob)
      onLogoUploaded(publicUrl)
    } catch (err) {
      setUploadError(`Upload failed: ${err instanceof Error ? err.message : 'Unknown error'}`)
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
    e.target.value = ''
  }

  const handleRemoveLogo = async () => {
    try {
      await deleteBrandingLogo()
      onLogoRemoved()
    } catch (err) {
      setUploadError(`Failed to remove logo: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
  }

  return (
    <div className={cn(cardBase, 'p-6')}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-pink-500 to-rose-600" />
        <div className="p-2 bg-pink-50 rounded-lg">
          <Palette className="h-5 w-5 text-pink-600" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-gray-900">Branding</h2>
          <p className="text-sm text-gray-500">Customize your app name, tagline, and logo</p>
        </div>
      </div>

      {/* Logo Upload */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-3">Logo</label>
        <div className="flex items-center gap-4">
          {/* Logo preview / upload area */}
          <button
            type="button"
            onClick={() => !uploading && inputRef.current?.click()}
            disabled={uploading}
            className={cn(
              'flex items-center justify-center w-48 h-16 rounded-xl border-2 border-dashed transition-all duration-200 overflow-hidden',
              logoUrl
                ? 'border-gray-200 bg-white hover:border-primary-300'
                : 'border-gray-300 bg-gray-50 hover:border-primary-400 hover:bg-primary-50',
              uploading && 'cursor-wait opacity-60'
            )}
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 text-gray-400 animate-spin" />
            ) : logoUrl ? (
              <img src={logoUrl} alt="Logo" className="h-12 max-w-[176px] object-contain" />
            ) : (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Upload className="h-4 w-4" />
                Upload logo
              </div>
            )}
          </button>

          {logoUrl && (
            <button
              type="button"
              onClick={handleRemoveLogo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-2">JPEG, PNG, or WebP. Max 5 MB. Recommended: 300x100 px.</p>
        {uploadError && (
          <p className="text-xs text-red-600 mt-1">{uploadError}</p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="hidden"
      />

      {/* App Name */}
      <div className="mb-4">
        <label htmlFor="brand-app-name" className="block text-sm font-medium text-gray-700 mb-1.5">
          App Name
        </label>
        <input
          id="brand-app-name"
          type="text"
          value={appName}
          onChange={(e) => onAppNameChange(e.target.value)}
          placeholder={BRANDING_DEFAULTS.appName}
          maxLength={40}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      {/* Tagline */}
      <div className="mb-4">
        <label htmlFor="brand-tagline" className="block text-sm font-medium text-gray-700 mb-1.5">
          Tagline
        </label>
        <input
          id="brand-tagline"
          type="text"
          value={tagline}
          onChange={(e) => onTaglineChange(e.target.value)}
          placeholder={BRANDING_DEFAULTS.tagline}
          maxLength={60}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      {/* Footer Text */}
      <div className="mb-6">
        <label htmlFor="brand-footer" className="block text-sm font-medium text-gray-700 mb-1.5">
          Footer Text
        </label>
        <input
          id="brand-footer"
          type="text"
          value={footerText}
          onChange={(e) => onFooterTextChange(e.target.value)}
          placeholder={BRANDING_DEFAULTS.footerText}
          maxLength={80}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      {/* Live Preview */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Sidebar Preview</label>
        <div className="border border-gray-200 rounded-xl bg-white/70 p-4 max-w-[260px]">
          <div className="flex h-12 items-center px-3 border-b border-gray-200/40">
            {logoUrl ? (
              <img src={logoUrl} alt={appName} className="h-7 max-w-[100px] object-contain" />
            ) : (
              <span className="text-lg font-bold bg-gradient-to-r from-primary-500 to-purple-600 bg-clip-text text-transparent">
                {appName || BRANDING_DEFAULTS.appName}
              </span>
            )}
            <span className="ml-2 text-[10px] font-medium text-gray-400 tracking-wide uppercase">
              {tagline || BRANDING_DEFAULTS.tagline}
            </span>
          </div>
          <div className="px-3 pt-2 space-y-1.5">
            <div className="h-2 w-20 bg-gray-200 rounded" />
            <div className="h-2 w-28 bg-gray-100 rounded" />
            <div className="h-2 w-24 bg-gray-100 rounded" />
          </div>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-4',
          message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        )}>
          {message.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          {message.text}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={saving || !canSave}
          className={cn(
            'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
            canSave && !saving
              ? 'bg-primary-600 text-white hover:bg-primary-700'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          )}
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Branding
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Defaults
        </button>
      </div>

      {/* Crop Modal */}
      {cropModalOpen && imageToCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={handleCropCancel}
          />
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-lg mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Crop Logo</h3>

            <div className="relative w-full h-64 bg-gray-900 rounded-lg">
              <Cropper
                image={imageToCrop}
                crop={crop}
                zoom={zoom}
                aspect={3}
                cropShape="rect"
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
