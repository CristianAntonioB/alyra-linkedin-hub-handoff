// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'
import { Bot, Cpu, Key, CheckCircle2, AlertCircle, Loader2, Settings as SettingsIcon, Pencil, X } from 'lucide-react'
import { cn, cardBase } from '@/lib/utils'
import { PROVIDERS, MODELS } from './settingsConstants'
import { ConfirmSaveDialog } from '@/components/common/ConfirmSaveDialog'
import type { AIProvider } from '@/lib/types'

interface AISettingsProps {
  provider: AIProvider
  apiKey: string
  model: string
  isEnabled: boolean
  hasExistingKey: boolean
  canConfigureAI: boolean
  saving: boolean
  message: { type: 'success' | 'error'; text: string } | null
  onProviderChange: (provider: AIProvider) => void
  onApiKeyChange: (key: string) => void
  onModelChange: (model: string) => void
  onSave: () => void
  onCancelEdit: () => void
}

export function AISettings({
  provider, apiKey, model, isEnabled, hasExistingKey, canConfigureAI, saving, message,
  onProviderChange, onApiKeyChange, onModelChange, onSave, onCancelEdit,
}: AISettingsProps) {
  const [editing, setEditing] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  // If AI hasn't been configured yet, allow editing (first-time setup)
  const isAlreadyConfigured = hasExistingKey && provider !== 'none'
  const locked = isAlreadyConfigured && !editing

  const handleCancelEdit = () => {
    setEditing(false)
    onCancelEdit()
  }

  const handleSaveClick = () => {
    setConfirmOpen(true)
  }

  const handleConfirmSave = () => {
    setConfirmOpen(false)
    onSave()
    setEditing(false)
  }

  return (
    <div className={cn(cardBase, 'p-6')}>
      {/* AI Configuration Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-accent-500 to-accent-700" />
        <div className="p-2 bg-accent-50 rounded-lg">
          <Bot className="h-5 w-5 text-accent-600" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-gray-900">AI Configuration</h2>
          <p className="text-sm text-gray-500">Configure your AI provider for content generation</p>
        </div>
        {locked && (
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-accent-600 bg-accent-50 border border-accent-200 rounded-lg hover:bg-accent-100 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Configuration
          </button>
        )}
      </div>

      {/* Provider Selection */}
      <div className="mb-6">
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
          <Cpu className="h-4 w-4" />
          AI Provider
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {PROVIDERS.map(p => (
            <button
              key={p.value}
              type="button"
              onClick={() => onProviderChange(p.value)}
              disabled={!canConfigureAI || locked}
              className={cn(
                'relative p-4 rounded-xl border-2 text-left transition-all duration-200',
                provider === p.value
                  ? 'border-primary-500 bg-primary-50 shadow-sm'
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-card',
                (!canConfigureAI || locked) && 'opacity-50 cursor-not-allowed'
              )}
            >
              <div className={cn(
                'h-10 w-10 rounded-lg flex items-center justify-center mb-3',
                p.value === 'openai' ? 'bg-green-100' :
                p.value === 'anthropic' ? 'bg-orange-100' :
                'bg-gray-100'
              )}>
                <Bot className={cn('h-5 w-5',
                  p.value === 'openai' ? 'text-green-600' :
                  p.value === 'anthropic' ? 'text-orange-600' :
                  'text-gray-400'
                )} />
              </div>
              <div className="font-semibold text-gray-900">{p.label}</div>
              <div className="text-xs text-gray-500 mt-1">{p.description}</div>
              {provider === p.value && (
                <CheckCircle2 className="absolute top-3 right-3 h-5 w-5 text-primary-500" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* API Key + Model — 2 column */}
      {provider !== 'none' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
              <Key className="h-4 w-4" />
              API Key
            </label>
            <div className="relative">
              <input
                type="password"
                value={apiKey}
                onChange={e => onApiKeyChange(e.target.value)}
                placeholder={hasExistingKey ? '••••••••••••••••' : `Enter your ${provider === 'openai' ? 'OpenAI' : 'Anthropic'} API key`}
                disabled={!canConfigureAI || locked}
                className={cn(
                  'w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl transition-all duration-200 placeholder:text-gray-400',
                  locked
                    ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
                    : 'bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:bg-gray-50 disabled:cursor-not-allowed'
                )}
              />
              {hasExistingKey && !apiKey && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {provider === 'openai'
                ? 'Get your API key from platform.openai.com'
                : 'Get your API key from console.anthropic.com'}
            </p>
          </div>

          {MODELS[provider].length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Model
              </label>
              <select
                value={model}
                onChange={e => onModelChange(e.target.value)}
                disabled={!canConfigureAI || locked}
                className={cn(
                  'w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl transition-all duration-200',
                  locked
                    ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
                    : 'bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:bg-gray-50 disabled:cursor-not-allowed'
                )}
              >
                {MODELS[provider].map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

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

      {/* Inline status strip */}
      <div className="flex items-center gap-4 mb-6 p-3 rounded-xl bg-gray-50 border border-gray-100 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">API Key:</span>
          <span className={`font-medium ${hasExistingKey || apiKey ? 'text-green-600' : 'text-gray-400'}`}>
            {hasExistingKey || apiKey ? 'Configured' : 'Not set'}
          </span>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <span className="text-gray-500">Status:</span>
          <span className={`font-medium ${isEnabled ? 'text-green-600' : 'text-gray-400'}`}>
            {isEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
      </div>

      {/* Save button */}
      {!locked && (
        <div className="pt-4 border-t border-gray-100 flex items-center gap-3">
          <button
            onClick={handleSaveClick}
            disabled={saving || !canConfigureAI}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <SettingsIcon className="h-4 w-4" />
                Save AI Settings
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
        </div>
      )}

      {/* Confirmation dialog */}
      <ConfirmSaveDialog
        isOpen={confirmOpen}
        title="Update AI Configuration"
        message="Are you sure you want to update your AI settings? Incorrect API keys or provider changes may temporarily disable AI-powered features."
        loading={saving}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
