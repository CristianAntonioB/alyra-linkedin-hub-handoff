// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Linkedin } from 'lucide-react'

type LinkedInMode = 'publish_now' | 'schedule'

interface ConfirmLinkedInDialogProps {
  mode: LinkedInMode | null
  onConfirm: () => void
  onCancel: () => void
  postTopic?: string
  scheduledDateLabel?: string
}

export function ConfirmLinkedInDialog({ mode, onConfirm, onCancel, postTopic, scheduledDateLabel }: ConfirmLinkedInDialogProps) {
  if (!mode) return null

  const isPublish = mode === 'publish_now'
  const title = isPublish ? 'Publish to LinkedIn?' : 'Schedule for LinkedIn?'
  const description = isPublish
    ? 'This will immediately publish the post to your team\u2019s LinkedIn profile.'
    : scheduledDateLabel
      ? `This will publish the post to LinkedIn on ${scheduledDateLabel}.`
      : 'This will immediately publish the post to your team\u2019s LinkedIn profile.'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />

      {/* Dialog */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 p-2 bg-[#0a66c2]/10 rounded-lg">
            <Linkedin className="h-5 w-5 text-[#0a66c2]" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{title}</h3>
            <p className="text-sm text-gray-600">{description}</p>
            {postTopic && (
              <p className="mt-2 text-sm text-gray-500">
                Post: <span className="font-medium text-gray-700">{postTopic}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-md text-sm font-medium text-white bg-[#0a66c2] hover:bg-[#004182]"
          >
            {isPublish ? 'Publish Now' : 'Schedule'}
          </button>
        </div>
      </div>
    </div>
  )
}
