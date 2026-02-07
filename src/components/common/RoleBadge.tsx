import { UserRole } from '@/lib/types'

interface RoleBadgeProps {
  role: UserRole
  size?: 'xs' | 'sm'
}

const roleConfig: Record<UserRole, { label: string; colors: string }> = {
  founder: {
    label: 'Founder',
    colors: 'bg-purple-100 text-purple-700 border-purple-300',
  },
  content_lead: {
    label: 'Content Lead',
    colors: 'bg-blue-100 text-blue-700 border-blue-300',
  },
  admin: {
    label: 'Admin',
    colors: 'bg-green-100 text-green-700 border-green-300',
  },
}

const sizeClasses = {
  xs: 'px-1.5 py-0.5 text-xs',
  sm: 'px-2 py-1 text-sm',
}

export function RoleBadge({ role, size = 'xs' }: RoleBadgeProps) {
  const config = roleConfig[role]
  const sizeClass = sizeClasses[size]

  return (
    <span
      className={`inline-flex items-center rounded-md border font-medium ${config.colors} ${sizeClass}`}
    >
      {config.label}
    </span>
  )
}
