// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { PageContainer } from '@/components/layout/PageContainer'
import { PostForm } from '@/components/posts/PostForm'
import { PermissionGate } from '@/components/common/PermissionGate'
import { useAuth } from '@/hooks/useAuth'

export function CreatePost() {
  const { canCreatePost } = useAuth()

  return (
    <PermissionGate allowed={canCreatePost} fallbackMessage="You do not have permission to create posts.">
      <PageContainer
        title="Create New Post"
        subtitle="Add a new post to your content calendar"
      >
        <PostForm mode="create" />
      </PageContainer>
    </PermissionGate>
  )
}
