import { User as UserIcon, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { cn, cardBase } from '@/lib/utils'
import { ROLES, ROLE_COLORS } from './settingsConstants'
import type { UserRole } from '@/lib/types'

interface ProfileSettingsProps {
  profileName: string
  onNameChange: (name: string) => void
  email: string
  role: UserRole
  isAdmin: boolean
  saving: boolean
  canSave: boolean
  onSave: () => void
  message: { type: 'success' | 'error'; text: string } | null
}

export function ProfileSettings({
  profileName,
  onNameChange,
  email,
  role,
  isAdmin,
  saving,
  canSave,
  onSave,
  message,
}: ProfileSettingsProps) {
  const roleLabel = ROLES.find(r => r.value === role)?.label ?? role

  return (
    <div className={cn(cardBase, 'p-6')}>
      {/* Section header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-primary-500 to-primary-700" />
        <div className="p-2 bg-primary-50 rounded-lg">
          <UserIcon className="h-5 w-5 text-primary-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
          <p className="text-sm text-gray-500">Manage your personal information</p>
        </div>
      </div>

      {/* Form fields — 2 column on sm+ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="profile-name" className="block text-sm font-medium text-gray-700 mb-1.5">
            Name
          </label>
          <input
            id="profile-name"
            type="text"
            value={profileName}
            onChange={e => onNameChange(e.target.value)}
            className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200 placeholder:text-gray-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Email
          </label>
          <input
            type="text"
            value={email}
            readOnly
            className="w-full px-4 py-2.5 text-sm border border-gray-100 rounded-xl bg-gray-50 text-gray-500 cursor-not-allowed"
          />
        </div>
      </div>

      {/* Role as colored pill */}
      <div className="mt-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
        <span className={cn(
          'inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium',
          ROLE_COLORS[role] ?? 'bg-gray-100 text-gray-700'
        )}>
          {roleLabel}
        </span>
        {!isAdmin && (
          <p className="text-xs text-gray-400 mt-1.5">Contact an admin to change your role</p>
        )}
      </div>

      {/* Status message */}
      {message && (
        <div className={cn(
          'flex items-center gap-2 p-3 rounded-xl mt-4 text-sm',
          message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        )}>
          {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {message.text}
        </div>
      )}

      {/* Save button */}
      <div className="mt-5 pt-4 border-t border-gray-100">
        <button
          onClick={onSave}
          disabled={saving || !canSave}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Profile'
          )}
        </button>
      </div>
    </div>
  )
}
