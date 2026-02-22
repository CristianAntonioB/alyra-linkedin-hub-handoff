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
