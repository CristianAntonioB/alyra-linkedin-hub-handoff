// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from 'react'
import { Upload, File, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const DEFAULT_ACCEPT = 'image/*,application/pdf,text/plain,text/markdown,.doc,.docx'
const DEFAULT_MAX_SIZE_MB = 10

// Known image extensions for fallback when browser reports empty MIME type (e.g. HEIC drag-and-drop)
const IMAGE_EXTENSIONS = new Set([
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp', 'tiff', 'tif', 'heic', 'heif', 'ico',
])

function getFileExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : ''
}

interface FileUploadZoneProps {
  onFileSelect: (file: File) => void
  accept?: string
  maxSizeMB?: number
  disabled?: boolean
  currentFileName?: string | null
  hint?: string
}

export function FileUploadZone({
  onFileSelect,
  accept = DEFAULT_ACCEPT,
  maxSizeMB = DEFAULT_MAX_SIZE_MB,
  disabled = false,
  currentFileName = null,
  hint,
}: FileUploadZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const maxSizeBytes = maxSizeMB * 1024 * 1024

  const validateFile = useCallback(
    (file: File): string | null => {
      if (file.size > maxSizeBytes) {
        return `File size exceeds ${maxSizeMB}MB limit`
      }

      // Block SVG files — they can contain embedded scripts (XSS risk)
      const ext = getFileExtension(file.name)
      if (file.type === 'image/svg+xml' || ext === 'svg') {
        return 'SVG files are not supported for security reasons'
      }

      // Parse the accept string into MIME type prefixes and extensions
      const acceptParts = accept.split(',').map((s) => s.trim())
      const mimeMatches = acceptParts.some((part) => {
        if (part.startsWith('.')) {
          // Extension check
          return file.name.toLowerCase().endsWith(part.toLowerCase())
        }
        if (part.endsWith('/*')) {
          // Wildcard MIME (e.g. image/*)
          const prefix = part.replace('/*', '')
          return file.type.startsWith(prefix)
        }
        // Exact MIME match
        return file.type === part
      })

      // Fallback: when browser reports empty MIME type (e.g. HEIC via drag-and-drop),
      // check if the file extension is a known image type and the accept string includes image/*
      if (!mimeMatches && !file.type && acceptParts.includes('image/*') && IMAGE_EXTENSIONS.has(ext)) {
        return null
      }

      if (!mimeMatches) {
        return 'File type is not supported'
      }

      return null
    },
    [accept, maxSizeBytes, maxSizeMB]
  )

  const handleFile = useCallback(
    (file: File) => {
      setError(null)
      const validationError = validateFile(file)
      if (validationError) {
        setError(validationError)
        return
      }
      setSelectedFileName(file.name)
      onFileSelect(file)
    },
    [validateFile, onFileSelect]
  )

  const handleDragOver = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()
      if (!disabled) {
        setIsDragOver(true)
      }
    },
    [disabled]
  )

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragOver(false)

      if (disabled) return

      const droppedFile = e.dataTransfer.files[0]
      if (droppedFile) {
        handleFile(droppedFile)
      }
    },
    [disabled, handleFile]
  )

  const handleInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0]
      if (selectedFile) {
        handleFile(selectedFile)
      }
      // Reset so the same file can be re-selected
      if (inputRef.current) {
        inputRef.current.value = ''
      }
    },
    [handleFile]
  )

  const handleClick = useCallback(() => {
    if (!disabled) {
      inputRef.current?.click()
    }
  }, [disabled])

  const displayName = selectedFileName || currentFileName

  return (
    <div className="space-y-2">
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'group relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-all duration-150 cursor-pointer',
          isDragOver && !disabled
            ? 'border-accent-500 bg-accent-50'
            : 'border-gray-200 bg-gradient-to-b from-gray-50/50 to-gray-50 hover:border-primary-300 hover:bg-primary-50/30',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <Upload className={cn('h-8 w-8 mb-2 transition-colors duration-150', isDragOver ? 'text-accent-500' : 'text-gray-400 group-hover:text-primary-500')} />
        <p className="text-sm text-gray-600">
          <span className="font-medium text-primary-600">Click to browse</span> or drag and drop
        </p>
        <p className="mt-1 text-xs text-gray-400">
          Max {maxSizeMB}MB{hint && ` \u00b7 ${hint}`}
        </p>

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleInputChange}
          disabled={disabled}
          className="hidden"
        />
      </div>

      {displayName && (
        <div className="flex items-center gap-2 rounded-lg bg-gray-50 border border-gray-200 px-3 py-2">
          <File className="h-4 w-4 text-gray-500 shrink-0" />
          <span className="text-sm text-gray-700 truncate">{displayName}</span>
          {selectedFileName && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setSelectedFileName(null)
                setError(null)
              }}
              className="ml-auto p-0.5 text-gray-400 hover:text-gray-600 rounded"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  )
}
