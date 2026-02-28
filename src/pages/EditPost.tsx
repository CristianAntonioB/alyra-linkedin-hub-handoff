// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useParams, useNavigate } from 'react-router-dom'
import { PageContainer } from '@/components/layout/PageContainer'
import { PostForm } from '@/components/posts/PostForm'
import { PermissionGate } from '@/components/common/PermissionGate'
import { useAuth } from '@/hooks/useAuth'
import { usePost } from '@/hooks/usePosts'

export function EditPost() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { canEditPost } = useAuth()
  const { post, loading, error } = usePost(id)

  if (!canEditPost) {
    return (
      <PermissionGate allowed={false} fallbackMessage="You do not have permission to edit posts." />
    )
  }

  if (loading) {
    return (
      <PageContainer title="Loading...">
        <div className="flex items-center justify-center p-12">
          <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
        </div>
      </PageContainer>
    )
  }

  if (error || !post) {
    return (
      <PageContainer title="Post Not Found">
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500 mb-4">
            {error || 'The post you are looking for does not exist.'}
          </p>
          <button
            onClick={() => navigate('/calendar')}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700"
          >
            Back to Calendar
          </button>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer
      title="Edit Post"
      subtitle={post.topic}
    >
      <PostForm post={post} mode="edit" />
    </PageContainer>
  )
}
