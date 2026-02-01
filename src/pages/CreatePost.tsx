import { PageContainer } from '@/components/layout/PageContainer'
import { PostForm } from '@/components/posts/PostForm'

export function CreatePost() {
  return (
    <PageContainer
      title="Create New Post"
      subtitle="Add a new post to your content calendar"
    >
      <PostForm mode="create" />
    </PageContainer>
  )
}
