// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'
import { Shield, Plus, Pencil, Trash2, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react'
import { cn, cardBase } from '@/lib/utils'
import { PERMISSION_LABELS } from './settingsConstants'
import type { CustomRole, RolePermissions } from '@/lib/types'

const DEFAULT_PERMISSIONS: RolePermissions = {
  can_create_post: false,
  can_edit_post: false,
  can_delete_post: false,
  can_approve_post: false,
  can_move_to_review: false,
  can_view_all_users: false,
  can_manage_users: false,
  can_configure_ai: false,
  can_use_ai_generation: false,
  can_manage_templates: false,
  can_view_ai_metrics: false,
  can_access_settings: false,
  can_manage_branding: false,
  can_manage_strategy: false,
  can_publish_linkedin: false,
  can_schedule_linkedin: false,
  can_manage_publishing_status: false,
}

const COLOR_OPTIONS = [
  { value: 'bg-blue-100 text-blue-700', label: 'Blue' },
  { value: 'bg-purple-100 text-purple-700', label: 'Purple' },
  { value: 'bg-amber-100 text-amber-700', label: 'Amber' },
  { value: 'bg-green-100 text-green-700', label: 'Green' },
  { value: 'bg-red-100 text-red-700', label: 'Red' },
  { value: 'bg-pink-100 text-pink-700', label: 'Pink' },
  { value: 'bg-indigo-100 text-indigo-700', label: 'Indigo' },
  { value: 'bg-teal-100 text-teal-700', label: 'Teal' },
  { value: 'bg-gray-100 text-gray-700', label: 'Gray' },
]

interface RoleManagementProps {
  roles: CustomRole[]
  rolesLoading: boolean
  onCreateRole: (role: { name: string; description?: string; permissions: RolePermissions; color?: string }) => Promise<{ success: boolean; error?: string }>
  onUpdateRole: (roleId: string, updates: { name?: string; description?: string | null; permissions?: RolePermissions; color?: string }) => Promise<{ success: boolean; error?: string }>
  onDeleteRole: (roleId: string) => Promise<{ success: boolean; error?: string }>
}

export function RoleManagement({
  roles,
  rolesLoading,
  onCreateRole,
  onUpdateRole,
  onDeleteRole,
}: RoleManagementProps) {
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Form state
  const [formName, setFormName] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formColor, setFormColor] = useState(COLOR_OPTIONS[0].value)
  const [formPermissions, setFormPermissions] = useState<RolePermissions>({ ...DEFAULT_PERMISSIONS })

  const openCreateForm = () => {
    setEditingRole(null)
    setIsCreating(true)
    setFormName('')
    setFormDescription('')
    setFormColor(COLOR_OPTIONS[0].value)
    setFormPermissions({ ...DEFAULT_PERMISSIONS })
    setMessage(null)
  }

  const openEditForm = (role: CustomRole) => {
    setIsCreating(false)
    setEditingRole(role)
    setFormName(role.name)
    setFormDescription(role.description ?? '')
    setFormColor(role.color)
    setFormPermissions({ ...role.permissions })
    setMessage(null)
  }

  const closeForm = () => {
    setEditingRole(null)
    setIsCreating(false)
    setMessage(null)
  }

  const handleSave = async () => {
    if (!formName.trim()) {
      setMessage({ type: 'error', text: 'Role name is required' })
      return
    }

    setSaving(true)
    setMessage(null)

    if (isCreating) {
      const result = await onCreateRole({
        name: formName.trim(),
        description: formDescription.trim() || undefined,
        permissions: formPermissions,
        color: formColor,
      })
      if (result.success) {
        setMessage({ type: 'success', text: 'Role created successfully!' })
        closeForm()
      } else {
        setMessage({ type: 'error', text: result.error || 'Failed to create role' })
      }
    } else if (editingRole) {
      const result = await onUpdateRole(editingRole.id, {
        name: formName.trim(),
        description: formDescription.trim() || null,
        permissions: formPermissions,
        color: formColor,
      })
      if (result.success) {
        setMessage({ type: 'success', text: 'Role updated successfully!' })
        closeForm()
      } else {
        setMessage({ type: 'error', text: result.error || 'Failed to update role' })
      }
    }
    setSaving(false)
  }

  const handleDelete = async (role: CustomRole) => {
    if (!confirm(`Delete the "${role.name}" role? Users assigned to this role will need to be reassigned first.`)) return

    const result = await onDeleteRole(role.id)
    if (result.success) {
      setMessage({ type: 'success', text: 'Role deleted successfully!' })
    } else {
      setMessage({ type: 'error', text: result.error || 'Failed to delete role' })
    }
  }

  const togglePermission = (key: string) => {
    setFormPermissions(prev => ({
      ...prev,
      [key]: !prev[key as keyof RolePermissions],
    }))
  }

  const showForm = isCreating || editingRole !== null

  // Group permissions by their group label
  const permissionGroups = Object.entries(PERMISSION_LABELS).reduce((groups, [key, { label, group }]) => {
    if (!groups[group]) groups[group] = []
    groups[group].push({ key, label })
    return groups
  }, {} as Record<string, { key: string; label: string }[]>)

  return (
    <div className={cn(cardBase, 'p-6')}>
      {/* Section header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-1 rounded-full bg-gradient-to-b from-indigo-500 to-indigo-700" />
          <div className="p-2 bg-indigo-50 rounded-lg">
            <Shield className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Roles</h2>
            <p className="text-sm text-gray-500">Define custom roles and their permissions</p>
          </div>
        </div>
        {!showForm && (
          <button
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Role
          </button>
        )}
      </div>

      {/* Status message (outside form) */}
      {message && !showForm && (
        <div className={cn(
          'flex items-center gap-2 p-3 rounded-xl mb-4 text-sm',
          message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        )}>
          {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {message.text}
        </div>
      )}

      {rolesLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
        </div>
      ) : showForm ? (
        /* ── Create / Edit Form ── */
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">
              {isCreating ? 'Create New Role' : `Edit: ${editingRole?.name}`}
            </h3>
            <button onClick={closeForm} className="p-1 text-gray-400 hover:text-gray-600">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Status message (inside form) */}
          {message && (
            <div className={cn(
              'flex items-center gap-2 p-3 rounded-xl text-sm',
              message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            )}>
              {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
              {message.text}
            </div>
          )}

          {/* Name + Description */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                type="text"
                value={formName}
                onChange={e => setFormName(e.target.value)}
                placeholder="e.g. Editor, Reviewer"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                value={formDescription}
                onChange={e => setFormDescription(e.target.value)}
                placeholder="Brief description"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Color selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Badge Color</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map(c => (
                <button
                  key={c.value}
                  onClick={() => setFormColor(c.value)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-medium transition-all',
                    c.value,
                    formColor === c.value ? 'ring-2 ring-offset-1 ring-gray-400' : 'opacity-70 hover:opacity-100'
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Permissions grid */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Permissions</label>
            <div className="space-y-4">
              {Object.entries(permissionGroups).map(([group, perms]) => (
                <div key={group}>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">{group}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {perms.map(({ key, label }) => (
                      <label key={key} className="flex items-center gap-2 cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={formPermissions[key as keyof RolePermissions] ?? false}
                          onChange={() => togglePermission(key)}
                          className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-sm text-gray-700 group-hover:text-gray-900">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Save / Cancel */}
          <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isCreating ? 'Create Role' : 'Save Changes'}
            </button>
            <button
              onClick={closeForm}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        /* ── Role List ── */
        <div className="space-y-3">
          {roles.map(role => {
            const permCount = Object.values(role.permissions).filter(Boolean).length
            return (
              <div key={role.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 transition-colors">
                <div className="flex items-center gap-3">
                  <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium', role.color)}>
                    {role.name}
                  </span>
                  {role.is_owner_role && (
                    <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">Owner</span>
                  )}
                  {role.description && (
                    <span className="text-xs text-gray-500 hidden sm:inline">{role.description}</span>
                  )}
                  <span className="text-xs text-gray-400">{permCount} permissions</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEditForm(role)}
                    className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors"
                    title="Edit role"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {!role.is_owner_role && (
                    <button
                      onClick={() => handleDelete(role)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                      title="Delete role"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
