// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { AlertTriangle, Linkedin, Loader2 } from 'lucide-react'
import { formatUserFacingError } from '@/lib/formatError'

interface LinkedInDeleteConfirmDialogProps {
  isOpen: boolean
  loading: boolean
  linkedInDeleteError: string | null
  onDeleteFromLinkedIn: () => void
  onDeleteLocalOnly: () => void
  onCancel: () => void
}

export function LinkedInDeleteConfirmDialog({
  isOpen,
  loading,
  linkedInDeleteError,
  onDeleteFromLinkedIn,
  onDeleteLocalOnly,
  onCancel,
}: LinkedInDeleteConfirmDialogProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={loading ? undefined : onCancel}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6 animate-scale-in">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 flex items-center gap-1.5">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <Linkedin className="h-5 w-5 text-[#0A66C2]" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Delete Published Post?
            </h3>
            <p className="text-sm text-gray-600">
              This post is live on LinkedIn. How would you like to proceed?
            </p>
          </div>
        </div>

        {/* Error banner when LinkedIn delete failed */}
        {linkedInDeleteError && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg break-words">
            <p className="text-sm font-medium text-amber-800">
              LinkedIn deletion failed
            </p>
            <p className="text-sm text-amber-700 mt-1">{formatUserFacingError(linkedInDeleteError)}</p>
            <p className="text-sm text-amber-700 mt-1">
              The post may still be live on LinkedIn. You can still remove it from the app.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2 mt-6">
          {/* Only show the LinkedIn delete button if no LinkedIn error yet */}
          {!linkedInDeleteError && (
            <button
              onClick={onDeleteFromLinkedIn}
              disabled={loading}
              className="w-full px-4 py-2 rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete from LinkedIn & App
            </button>
          )}
          <button
            onClick={onDeleteLocalOnly}
            disabled={loading}
            className="w-full px-4 py-2 rounded-md text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Remove from App Only
          </button>
          <button
            onClick={onCancel}
            disabled={loading}
            className="w-full px-4 py-2 rounded-md text-sm font-medium text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
