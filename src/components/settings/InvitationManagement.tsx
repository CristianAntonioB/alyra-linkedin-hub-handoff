// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'
import { ShieldCheck, CheckCircle2, AlertCircle, Loader2, RotateCw, XCircle, Clock, Shield, Copy, Check } from 'lucide-react'
import { cn, cardBase, formatDate } from '@/lib/utils'
import type { InvitationWithRelations, CustomRole, RegistrationMode } from '@/lib/types'

interface InvitationManagementProps {
  invitations: InvitationWithRelations[]
  roles: CustomRole[]
  registrationMode: RegistrationMode
  loading: boolean
  loadingSettings: boolean
  onInvite: (email: string, roleId: string) => Promise<{ success: boolean; error?: string }>
  onRevoke: (invitationId: string) => Promise<{ success: boolean; error?: string }>
  onResend: (invitationId: string) => Promise<{ success: boolean; error?: string }>
  onRegistrationModeChange: (mode: RegistrationMode) => Promise<{ success: boolean; error?: string }>
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  accepted: 'bg-green-50 text-green-700',
  revoked: 'bg-gray-100 text-gray-500',
  expired: 'bg-red-50 text-red-600',
}

function getTimeRemaining(expiresAt: string): string {
  const now = new Date()
  const expiry = new Date(expiresAt)
  const diff = expiry.getTime() - now.getTime()

  if (diff <= 0) return 'Expired'

  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

  if (days > 0) return `${days}d ${hours}h left`
  if (hours > 0) return `${hours}h left`

  const minutes = Math.floor(diff / (1000 * 60))
  return `${minutes}m left`
}

export function InvitationManagement({
  invitations,
  roles,
  registrationMode,
  loading,
  loadingSettings,
  onInvite,
  onRevoke,
  onResend,
  onRegistrationModeChange,
}: InvitationManagementProps) {
  const [email, setEmail] = useState('')
  const [roleId, setRoleId] = useState('33333333-3333-3333-3333-333333333333')
  const [sending, setSending] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [togglingMode, setTogglingMode] = useState(false)
  const [copied, setCopied] = useState(false)

  const pendingInvitations = invitations.filter(i => i.status === 'pending' || i.status === 'expired')
  const pastInvitations = invitations.filter(i => i.status === 'accepted' || i.status === 'revoked')

  const handleInvite = async () => {
    const trimmed = email.trim()
    if (!trimmed) return

    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setMessage({ type: 'error', text: 'Please enter a valid email address.' })
      return
    }

    setSending(true)
    setMessage(null)

    const result = await onInvite(trimmed, roleId)

    setSending(false)
    if (result.success) {
      setEmail('')
      setMessage({ type: 'success', text: `${trimmed} approved for registration` })
      setTimeout(() => setMessage(null), 4000)
    } else {
      setMessage({ type: 'error', text: result.error ?? 'Failed to approve email.' })
    }
  }

  const handleRevoke = async (id: string) => {
    setActionId(id)
    const result = await onRevoke(id)
    setActionId(null)
    if (!result.success) {
      setMessage({ type: 'error', text: result.error ?? 'Failed to revoke.' })
    }
  }

  const handleResend = async (id: string) => {
    setActionId(id)
    const result = await onResend(id)
    setActionId(null)
    if (result.success) {
      setMessage({ type: 'success', text: 'Access window extended by 7 days.' })
      setTimeout(() => setMessage(null), 4000)
    } else {
      setMessage({ type: 'error', text: result.error ?? 'Failed to extend access window.' })
    }
  }

  const handleModeToggle = async () => {
    const newMode: RegistrationMode = registrationMode === 'open' ? 'invitation_only' : 'open'
    setTogglingMode(true)
    const result = await onRegistrationModeChange(newMode)
    setTogglingMode(false)
    if (!result.success) {
      setMessage({ type: 'error', text: result.error ?? 'Failed to update registration mode.' })
    }
  }

  // Non-owner roles only (can't invite someone as Owner)
  const assignableRoles = roles.filter(r => !r.is_owner_role)

  return (
    <div className={cn(cardBase, 'p-6')}>
      {/* Section header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-teal-500 to-teal-700" />
        <div className="p-2 bg-teal-50 rounded-lg">
          <ShieldCheck className="h-5 w-5 text-teal-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Approved Emails</h2>
          <p className="text-sm text-gray-500">Pre-approve email addresses for workspace access</p>
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-xl mb-6 bg-teal-50/60 border border-teal-100 text-sm text-teal-700">
        <p>No emails are sent automatically. Share the signup link with approved users directly.</p>
        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.origin)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
          }}
          className="flex items-center gap-1.5 shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium bg-teal-100 hover:bg-teal-200 text-teal-700 transition-colors"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied!' : 'Copy signup link'}
        </button>
      </div>

      {/* Status message */}
      {message && (
        <div className={cn(
          'flex items-center gap-2 p-3 rounded-xl mb-6 text-sm',
          message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        )}>
          {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {message.text}
        </div>
      )}

      {/* Registration Mode Toggle */}
      <div className="bg-gray-50 rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-gray-600" />
            <div>
              <p className="font-medium text-gray-900">Registration Mode</p>
              <p className="text-sm text-gray-500">
                {registrationMode === 'open'
                  ? 'Anyone can sign up and access this workspace'
                  : 'Only pre-approved emails can register'}
              </p>
            </div>
          </div>
          <button
            onClick={handleModeToggle}
            disabled={togglingMode || loadingSettings}
            className={cn(
              'relative inline-flex h-7 w-[52px] shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-teal-500/30',
              registrationMode === 'invitation_only' ? 'bg-teal-500' : 'bg-gray-300',
              (togglingMode || loadingSettings) && 'opacity-60 cursor-not-allowed'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-1',
                registrationMode === 'invitation_only' ? 'translate-x-[27px]' : 'translate-x-1'
              )}
            />
          </button>
        </div>
        {registrationMode === 'invitation_only' && (
          <p className="text-xs text-teal-600 mt-2 ml-8">Approved-only mode is active. Existing users are not affected.</p>
        )}
      </div>

      {/* Invite Form */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Approve a new email</label>
        <div className="flex gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleInvite() }}
            placeholder="user@example.com"
            className="flex-1 min-w-0 rounded-xl border border-gray-200 px-4 py-2.5 text-sm bg-white focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20 focus:outline-none transition-colors"
          />
          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm bg-white focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20 focus:outline-none transition-colors"
          >
            {assignableRoles.map(r => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          <button
            onClick={handleInvite}
            disabled={sending || !email.trim()}
            className={cn(
              'rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-all duration-200',
              'bg-teal-500 hover:bg-teal-600 active:scale-[0.97]',
              (sending || !email.trim()) && 'opacity-50 cursor-not-allowed'
            )}
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Approve'}
          </button>
        </div>
      </div>

      {/* Pending / Expired Invitations */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-teal-500" />
        </div>
      ) : pendingInvitations.length > 0 ? (
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Pending Approvals</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Approved By</th>
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Expires</th>
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-right py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pendingInvitations.map(inv => {
                  const isExpired = inv.status === 'expired' || new Date(inv.expires_at) <= new Date()
                  const isActioning = actionId === inv.id
                  return (
                    <tr key={inv.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3 px-3 text-sm font-medium text-gray-900">{inv.email}</td>
                      <td className="py-3 px-3">
                        <span className={cn('text-xs px-2.5 py-1 rounded-full font-medium', inv.role?.color ?? 'bg-gray-100 text-gray-700')}>
                          {inv.role?.name ?? 'Unknown'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-sm text-gray-600">
                        {inv.invited_by_profile?.name ?? 'Unknown'}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 text-sm">
                          <Clock className="h-3.5 w-3.5 text-gray-400" />
                          <span className={isExpired ? 'text-red-600 font-medium' : 'text-gray-600'}>
                            {isExpired ? 'Expired' : getTimeRemaining(inv.expires_at)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium capitalize', STATUS_STYLES[isExpired ? 'expired' : inv.status])}>
                          {isExpired ? 'Expired' : inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleResend(inv.id)}
                            disabled={isActioning}
                            className="flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700 disabled:opacity-50"
                            title="Extend access window by 7 days"
                          >
                            {isActioning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
                            Extend
                          </button>
                          <button
                            onClick={() => handleRevoke(inv.id)}
                            disabled={isActioning}
                            className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-6 text-sm text-gray-400 mb-6">
          No pending approvals
        </div>
      )}

      {/* Past Approvals (accepted/revoked) */}
      {pastInvitations.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors mb-3 select-none">
            Past Approvals ({pastInvitations.length})
          </summary>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-left py-2.5 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pastInvitations.map(inv => (
                  <tr key={inv.id} className="opacity-60">
                    <td className="py-3 px-3 text-sm text-gray-700">{inv.email}</td>
                    <td className="py-3 px-3">
                      <span className={cn('text-xs px-2.5 py-1 rounded-full font-medium', inv.role?.color ?? 'bg-gray-100 text-gray-700')}>
                        {inv.role?.name ?? 'Unknown'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium capitalize', STATUS_STYLES[inv.status])}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-sm text-gray-500">
                      {inv.accepted_at ? formatDate(inv.accepted_at) : formatDate(inv.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  )
}
