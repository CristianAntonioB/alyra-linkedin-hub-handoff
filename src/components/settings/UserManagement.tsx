// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'
import { Users, CheckCircle2, AlertCircle, Loader2, UserX, UserCheck } from 'lucide-react'
import { cn, cardBase, formatDate } from '@/lib/utils'
import type { Profile, CustomRole } from '@/lib/types'

interface UserManagementProps {
  users: Profile[]
  roles: CustomRole[]
  currentUserId: string | undefined
  usersLoading: boolean
  updating: string | null
  userMessage: { type: 'success' | 'error'; text: string } | null
  onRoleChange: (userId: string, newRoleId: string) => void
  onDeactivate: (userId: string) => void
  onReactivate: (userId: string) => void
}

export function UserManagement({
  users,
  roles,
  currentUserId,
  usersLoading,
  updating,
  userMessage,
  onRoleChange,
  onDeactivate,
  onReactivate,
}: UserManagementProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const handleDeactivateClick = (userId: string) => {
    if (confirmingId === userId) {
      setConfirmingId(null)
      onDeactivate(userId)
    } else {
      setConfirmingId(userId)
    }
  }

  const handleReactivateClick = (userId: string) => {
    onReactivate(userId)
  }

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
          <p className="text-sm text-gray-500">Manage user roles and access</p>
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
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => {
                const isCurrentUser = u.id === currentUserId
                const isUpdating = updating === u.id
                const isOwner = u.role?.is_owner_role === true
                const isDeactivated = !u.is_active
                const roleColor = u.role?.color ?? 'bg-gray-100 text-gray-700'
                const isConfirming = confirmingId === u.id
                return (
                  <tr key={u.id} className={cn('hover:bg-gray-50/80 transition-colors', isDeactivated && 'opacity-50')}>
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-3">
                        {u.avatar_url ? (
                          <img
                            src={u.avatar_url}
                            alt={u.name}
                            className={cn('h-10 w-10 rounded-xl object-cover', isDeactivated && 'grayscale')}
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
                          value={u.role_id}
                          onChange={(e) => onRoleChange(u.id, e.target.value)}
                          disabled={isCurrentUser || isUpdating || isDeactivated}
                          className={cn(
                            'appearance-none text-sm px-3 py-1.5 rounded-full font-medium border-0 cursor-pointer pr-7',
                            'focus:ring-2 focus:ring-primary/20 focus:outline-none',
                            roleColor,
                            (isCurrentUser || isUpdating || isDeactivated) && 'opacity-60 cursor-not-allowed'
                          )}
                        >
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                        {isUpdating && (
                          <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-primary" />
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-3">
                      {isDeactivated ? (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-600">
                          Deactivated
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium bg-green-50 text-green-700">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-3 text-sm text-gray-500">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="py-4 px-3">
                      <div className="flex items-center justify-end">
                        {/* Hide action for current user and owner */}
                        {!isCurrentUser && !isOwner && (
                          isDeactivated ? (
                            <button
                              onClick={() => handleReactivateClick(u.id)}
                              disabled={isUpdating}
                              className="flex items-center gap-1 text-xs font-medium text-green-600 hover:text-green-700 disabled:opacity-50"
                            >
                              {isUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" />}
                              Reactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => handleDeactivateClick(u.id)}
                              disabled={isUpdating}
                              className={cn(
                                'flex items-center gap-1 text-xs font-medium disabled:opacity-50',
                                isConfirming
                                  ? 'text-white bg-red-500 hover:bg-red-600 px-2.5 py-1 rounded-lg'
                                  : 'text-red-500 hover:text-red-600'
                              )}
                            >
                              {isUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserX className="h-3.5 w-3.5" />}
                              {isConfirming ? 'Confirm' : 'Deactivate'}
                            </button>
                          )
                        )}
                      </div>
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
