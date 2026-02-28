// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'
import { Linkedin, Key, Users, CheckCircle2, AlertCircle, AlertTriangle, Loader2, Unlink, ExternalLink, Pencil, X } from 'lucide-react'
import { cn, cardBase, formatDate } from '@/lib/utils'
import { ConfirmSaveDialog } from '@/components/common/ConfirmSaveDialog'
import type { LinkedInConnectionSafe } from '@/lib/types'

interface LinkedInSettingsProps {
  // API config
  liClientId: string
  liClientSecret: string
  liRedirectUri: string
  hasExistingSecret: boolean
  isConfigured: boolean
  savingConfig: boolean
  configMessage: { type: 'success' | 'error'; text: string } | null
  onClientIdChange: (v: string) => void
  onClientSecretChange: (v: string) => void
  onRedirectUriChange: (v: string) => void
  onSaveConfig: () => void
  onCancelEdit: () => void
  // Connection
  isOAuthReady: boolean
  isTeamConnected: boolean
  isTeamExpired: boolean
  teamConnection: LinkedInConnectionSafe | null
  linkedInLoading: boolean
  linkedInError: string | null
  onConnect: () => void
  onDisconnect: () => void
}

export function LinkedInSettings({
  liClientId, liClientSecret, liRedirectUri, hasExistingSecret, isConfigured,
  savingConfig, configMessage, onClientIdChange, onClientSecretChange, onRedirectUriChange, onSaveConfig, onCancelEdit,
  isOAuthReady, isTeamConnected, isTeamExpired, teamConnection, linkedInLoading, linkedInError,
  onConnect, onDisconnect,
}: LinkedInSettingsProps) {
  const [editing, setEditing] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  // If not configured yet, always allow editing (first-time setup)
  const locked = isConfigured && !editing

  const canSaveConfig = liClientId.trim() && liRedirectUri.trim() && (liClientSecret.trim() || hasExistingSecret)

  const handleCancelEdit = () => {
    setEditing(false)
    onCancelEdit()
  }

  const handleSaveClick = () => {
    setConfirmOpen(true)
  }

  const handleConfirmSave = () => {
    setConfirmOpen(false)
    onSaveConfig()
    setEditing(false)
  }

  return (
    <div className={cn(cardBase, 'p-6')}>
      {/* Section header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-1 rounded-full bg-[#0a66c2]" />
        <div className="p-2 bg-[#0a66c2]/10 rounded-lg">
          <Linkedin className="h-5 w-5 text-[#0a66c2]" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">LinkedIn</h2>
          <p className="text-sm text-gray-500">API credentials and team connection</p>
        </div>
      </div>

      {/* ─── API Credentials ─── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Key className="h-4 w-4" />
            API Credentials
          </h3>
          {locked && (
            <button
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0a66c2] bg-[#0a66c2]/5 border border-[#0a66c2]/20 rounded-lg hover:bg-[#0a66c2]/10 transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Credentials
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="li-client-id" className="block text-sm font-medium text-gray-700 mb-1.5">
              Client ID
            </label>
            <input
              id="li-client-id"
              type="text"
              value={liClientId}
              onChange={e => onClientIdChange(e.target.value)}
              disabled={locked}
              placeholder="Enter your LinkedIn app Client ID"
              className={cn(
                'w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl transition-all duration-200 placeholder:text-gray-400',
                locked
                  ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
                  : 'bg-white focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]'
              )}
            />
          </div>

          <div>
            <label htmlFor="li-redirect-uri" className="block text-sm font-medium text-gray-700 mb-1.5">
              Redirect URI
            </label>
            <input
              id="li-redirect-uri"
              type="text"
              value={liRedirectUri}
              onChange={e => onRedirectUriChange(e.target.value)}
              disabled={locked}
              placeholder={`${window.location.origin}/auth/linkedin/callback`}
              className={cn(
                'w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl transition-all duration-200 placeholder:text-gray-400',
                locked
                  ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
                  : 'bg-white focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]'
              )}
            />
            <p className="text-xs text-gray-500 mt-1">
              Must match the redirect URI configured in your LinkedIn Developer App.
            </p>
          </div>
        </div>

        {/* Client Secret — full width */}
        <div className="mt-4">
          <label htmlFor="li-client-secret" className="block text-sm font-medium text-gray-700 mb-1.5">
            Client Secret
          </label>
          <div className="relative">
            <input
              id="li-client-secret"
              type="password"
              value={liClientSecret}
              onChange={e => onClientSecretChange(e.target.value)}
              disabled={locked}
              placeholder={hasExistingSecret ? '••••••••••••••••' : 'Enter your LinkedIn app Client Secret'}
              className={cn(
                'w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl transition-all duration-200 placeholder:text-gray-400',
                locked
                  ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
                  : 'bg-white focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]'
              )}
            />
            {hasExistingSecret && !liClientSecret && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              </div>
            )}
          </div>
        </div>

        {/* Status + message */}
        <div className="mt-4 flex items-center gap-2">
          <span className="text-sm text-gray-500">Status:</span>
          <span className={`text-sm font-medium ${isConfigured ? 'text-green-600' : 'text-gray-400'}`}>
            {isConfigured ? 'Configured' : 'Not configured'}
          </span>
        </div>

        {configMessage && (
          <div className={cn(
            'flex items-center gap-2 p-3 rounded-xl mt-4 text-sm',
            configMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          )}>
            {configMessage.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            {configMessage.text}
          </div>
        )}

        {!locked && (
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={handleSaveClick}
              disabled={savingConfig || !canSaveConfig}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#0a66c2] text-white rounded-xl text-sm font-medium hover:bg-[#004182] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {savingConfig ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Linkedin className="h-4 w-4" />
                  Save Credentials
                </>
              )}
            </button>
            {editing && (
              <button
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            )}
            <a
              href="https://www.linkedin.com/developers/apps"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-[#0a66c2] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              LinkedIn Developer Portal
            </a>
          </div>
        )}
      </div>

      {/* ─── Team Connection ─── */}
      {isOAuthReady && (
        <div className="mt-8 pt-8 border-t border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-4">
            <Users className="h-4 w-4" />
            Team Connection
          </h3>

          {linkedInLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-[#0a66c2]" />
            </div>
          ) : isTeamConnected ? (
            <div className="space-y-4">
              {/* Connection status */}
              <div className={cn(
                'flex items-center gap-3 p-4 rounded-xl border',
                isTeamExpired ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'
              )}>
                {isTeamExpired ? (
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className={`font-medium ${isTeamExpired ? 'text-amber-800' : 'text-green-800'}`}>
                    {isTeamExpired ? 'Token Expired' : 'LinkedIn Connected'}
                  </p>
                  <p className={`text-sm ${isTeamExpired ? 'text-amber-600' : 'text-green-600'}`}>
                    Member ID: {teamConnection?.linkedin_member_id}
                  </p>
                  {teamConnection?.token_expires_at && (
                    <p className={`text-xs mt-1 ${isTeamExpired ? 'text-amber-500' : 'text-green-500'}`}>
                      {isTeamExpired ? 'Expired' : 'Expires'}: {formatDate(teamConnection.token_expires_at)}
                    </p>
                  )}
                </div>
              </div>

              {isTeamExpired && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                  <p className="text-sm text-amber-700">
                    Your LinkedIn token has expired. Please reconnect to continue publishing posts.
                  </p>
                </div>
              )}

              {/* Team connection info */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-800">Team-wide Connection</span>
                </div>
                <p className="text-sm text-blue-700">
                  All team members can publish posts using this LinkedIn account when scheduling content.
                </p>
              </div>

              {/* Disconnect */}
              <button
                onClick={onDisconnect}
                className="inline-flex items-center gap-2 px-4 py-2 text-red-600 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition-colors text-sm font-medium"
              >
                <Unlink className="h-4 w-4" />
                Disconnect LinkedIn
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {linkedInError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                  <p className="text-sm text-red-700">{linkedInError}</p>
                </div>
              )}

              <div className="text-center py-4">
                <p className="text-gray-600 mb-4 text-sm">
                  Connect your LinkedIn account to enable direct post publishing for the entire team.
                </p>
                <button
                  onClick={onConnect}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0a66c2] text-white rounded-xl text-sm font-medium hover:bg-[#004182] transition-colors"
                >
                  <Linkedin className="h-5 w-5" />
                  Connect Team LinkedIn Account
                </button>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl">
                <p className="text-sm text-gray-600">
                  <strong>Note:</strong> This will create a shared LinkedIn connection that all team members
                  can use when scheduling posts. Only admins and founders can manage this connection.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation dialog */}
      <ConfirmSaveDialog
        isOpen={confirmOpen}
        title="Update LinkedIn Credentials"
        message="Are you sure you want to update your LinkedIn API credentials? This may affect your team's ability to publish posts if the values are incorrect."
        loading={savingConfig}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
