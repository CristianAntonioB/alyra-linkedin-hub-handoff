import { Users, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { cn, cardBase, formatDate } from '@/lib/utils'
import { ROLES, ROLE_COLORS } from './settingsConstants'
import type { Profile, UserRole, SpecialPermissions } from '@/lib/types'

interface UserManagementProps {
  users: Profile[]
  currentUserId: string | undefined
  usersLoading: boolean
  updating: string | null
  userMessage: { type: 'success' | 'error'; text: string } | null
  onRoleChange: (userId: string, newRole: UserRole) => void
  onPermissionChange: (userId: string, perms: SpecialPermissions) => void
}

function PermissionToggle({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className={cn('flex items-center gap-1.5 cursor-pointer', disabled && 'opacity-60 cursor-not-allowed')}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-[#0a66c2]' : 'bg-gray-300',
          disabled && 'cursor-not-allowed'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-3 w-3 rounded-full bg-white shadow transform transition-transform duration-200 mt-0.5',
            checked ? 'translate-x-3.5 ml-0' : 'translate-x-0.5'
          )}
        />
      </button>
      <span className="text-xs text-gray-600 whitespace-nowrap">{label}</span>
    </label>
  )
}

export function UserManagement({
  users,
  currentUserId,
  usersLoading,
  updating,
  userMessage,
  onRoleChange,
  onPermissionChange,
}: UserManagementProps) {
  return (
    <div className={cn(cardBase, 'p-6')}>
      {/* Section header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-purple-500 to-purple-700" />
        <div className="p-2 bg-purple-50 rounded-lg">
          <Users className="h-5 w-5 text-purple-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">User Management</h2>
          <p className="text-sm text-gray-500">Manage user roles and permissions</p>
        </div>
      </div>

      {/* Status message */}
      {userMessage && (
        <div className={cn(
          'flex items-center gap-2 p-3 rounded-xl mb-6 text-sm',
          userMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        )}>
          {userMessage.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {userMessage.text}
        </div>
      )}

      {usersLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Content Permissions</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => {
                const isCurrentUser = u.id === currentUserId
                const isUpdating = updating === u.id
                const hasRoleAccess = ['admin', 'founder'].includes(u.role)
                const perms: SpecialPermissions = u.special_permissions ?? {}
                return (
                  <tr key={u.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-3">
                        {u.avatar_url ? (
                          <img
                            src={u.avatar_url}
                            alt={u.name}
                            className="h-10 w-10 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <span className="text-sm font-medium text-primary">
                              {u.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="font-medium text-gray-900">{u.name}</span>
                          {isCurrentUser && (
                            <span className="ml-1.5 text-xs text-gray-400">(you)</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-3 text-sm text-gray-600">{u.email}</td>
                    <td className="py-4 px-3">
                      <div className="relative">
                        <select
                          value={u.role}
                          onChange={(e) => onRoleChange(u.id, e.target.value as UserRole)}
                          disabled={isCurrentUser || isUpdating}
                          className={cn(
                            'appearance-none text-sm px-3 py-1.5 rounded-full font-medium border-0 cursor-pointer pr-7',
                            'focus:ring-2 focus:ring-primary/20 focus:outline-none',
                            ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-700',
                            (isCurrentUser || isUpdating) && 'opacity-60 cursor-not-allowed'
                          )}
                        >
                          {ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        {isUpdating && (
                          <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-primary" />
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-3">
                      {hasRoleAccess ? (
                        <span className="text-xs text-gray-400 italic">Included with role</span>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-3">
                            <PermissionToggle
                              label="Publish"
                              checked={perms.can_publish_linkedin === true}
                              disabled={isCurrentUser || isUpdating}
                              onChange={(checked) =>
                                onPermissionChange(u.id, { ...perms, can_publish_linkedin: checked })
                              }
                            />
                            <PermissionToggle
                              label="Schedule"
                              checked={perms.can_schedule_linkedin === true}
                              disabled={isCurrentUser || isUpdating}
                              onChange={(checked) =>
                                onPermissionChange(u.id, { ...perms, can_schedule_linkedin: checked })
                              }
                            />
                          </div>
                          {(perms.can_publish_linkedin || perms.can_schedule_linkedin) && (
                            <p className="text-[10px] text-green-600">Full content workflow enabled</p>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-3 text-sm text-gray-500">
                      {formatDate(u.created_at)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
