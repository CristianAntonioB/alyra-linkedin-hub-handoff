/**
 * Post to LinkedIn Component (Phase 5)
 *
 * Button and modal for immediately posting content to LinkedIn.
 */

import { useState } from 'react'
import { Send, Loader2, CheckCircle, AlertCircle, X, Linkedin } from 'lucide-react'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'
import { publishPostNow, isOAuthConfigured } from '@/services/linkedin'

interface PostToLinkedInProps {
  postId: string
  postContent: string | null
  postTopic: string
  onSuccess?: (linkedInUrn: string) => void
  onError?: (error: string) => void
}

type PostStatus = 'idle' | 'confirming' | 'posting' | 'success' | 'error'

export function PostToLinkedIn({
  postId,
  postContent,
  postTopic,
  onSuccess,
  onError,
}: PostToLinkedInProps) {
  const [status, setStatus] = useState<PostStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { isConnected, isExpired } = useLinkedInConnection()
  const oauthConfigured = isOAuthConfigured()

  const canPost = isConnected && !isExpired && postContent && postContent.length > 0

  const handlePostClick = () => {
    if (!canPost) return
    setStatus('confirming')
  }

  const handleConfirmPost = async () => {
    setStatus('posting')
    setErrorMessage(null)

    const result = await publishPostNow(postId)

    if (result.success && result.linkedInUrn) {
      setStatus('success')
      onSuccess?.(result.linkedInUrn)
    } else {
      setErrorMessage(result.error || 'Failed to post to LinkedIn')
      setStatus('error')
      onError?.(result.error || 'Failed to post to LinkedIn')
    }
  }

  const handleClose = () => {
    setStatus('idle')
    setErrorMessage(null)
  }

  // Button states
  if (!oauthConfigured) {
    return (
      <button
        disabled
        className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-400 rounded-lg cursor-not-allowed"
      >
        <AlertCircle className="h-4 w-4" />
        <span>LinkedIn temporarily unavailable</span>
      </button>
    )
  }

  if (!isConnected) {
    return (
      <button
        disabled
        className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-400 rounded-lg cursor-not-allowed"
      >
        <Linkedin className="h-4 w-4" />
        <span>Connect LinkedIn to post</span>
      </button>
    )
  }

  if (isExpired) {
    return (
      <button
        disabled
        className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 rounded-lg cursor-not-allowed"
      >
        <AlertCircle className="h-4 w-4" />
        <span>LinkedIn token expired</span>
      </button>
    )
  }

  if (!postContent) {
    return (
      <button
        disabled
        className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-400 rounded-lg cursor-not-allowed"
      >
        <Send className="h-4 w-4" />
        <span>Add content to post</span>
      </button>
    )
  }

  return (
    <>
      {/* Main button */}
      <button
        onClick={handlePostClick}
        disabled={status !== 'idle'}
        className="flex items-center gap-2 px-4 py-2 bg-[#0A66C2] text-white rounded-lg hover:bg-[#004182] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {status === 'posting' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Posting...</span>
          </>
        ) : status === 'success' ? (
          <>
            <CheckCircle className="h-4 w-4" />
            <span>Posted!</span>
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            <span>Post to LinkedIn</span>
          </>
        )}
      </button>

      {/* Confirmation modal */}
      {status === 'confirming' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">Confirm Post</h3>
              <button
                onClick={handleClose}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-gray-600">
                You are about to post the following content to LinkedIn:
              </p>

              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 max-h-60 overflow-y-auto">
                <p className="text-sm font-medium text-gray-700 mb-2">{postTopic}</p>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{postContent}</p>
              </div>

              <p className="text-sm text-amber-600 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                This action cannot be undone
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
              <button
                onClick={handleClose}
                className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPost}
                className="flex items-center gap-2 px-4 py-2 bg-[#0A66C2] text-white rounded-lg hover:bg-[#004182] transition-colors"
              >
                <Send className="h-4 w-4" />
                <span>Post Now</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success modal */}
      {status === 'success' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Posted to LinkedIn!
            </h3>
            <p className="text-gray-600 mb-6">
              Your content has been successfully published.
            </p>
            <button
              onClick={handleClose}
              className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Error modal */}
      {status === 'error' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Failed to Post
            </h3>
            <p className="text-gray-600 mb-6">
              {errorMessage || 'An error occurred while posting to LinkedIn.'}
            </p>
            <button
              onClick={handleClose}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  )
}
