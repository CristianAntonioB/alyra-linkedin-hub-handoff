// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'
import {
  Bell, BellOff, CheckCircle2, AlertCircle, Loader2,
  MessageCircle, AtSign, Clock, TrendingUp, AlertTriangle, BarChart3, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cn, cardBase } from '@/lib/utils'
import type { NotificationPrefs, NotificationType } from '@/lib/types'

const ICON_MAP: Record<NotificationType, { Icon: LucideIcon; color: string; bg: string }> = {
  comment_on_post:       { Icon: MessageCircle,  color: 'text-blue-600',    bg: 'bg-blue-50' },
  comment_reply:         { Icon: MessageCircle,  color: 'text-primary-600', bg: 'bg-primary-50' },
  mention:               { Icon: AtSign,         color: 'text-indigo-600',  bg: 'bg-indigo-50' },
  approval_pending:      { Icon: Clock,          color: 'text-amber-600',   bg: 'bg-amber-50' },
  approval_done:         { Icon: CheckCircle2,   color: 'text-green-600',   bg: 'bg-green-50' },
  changes_requested:     { Icon: AlertCircle,    color: 'text-red-600',     bg: 'bg-red-50' },
  performance_milestone: { Icon: TrendingUp,     color: 'text-green-600',   bg: 'bg-green-50' },
  deadline_warning:      { Icon: AlertTriangle,  color: 'text-amber-600',   bg: 'bg-amber-50' },
  content_gap:           { Icon: BarChart3,      color: 'text-purple-600',  bg: 'bg-purple-50' },
  engagement_spike:      { Icon: Zap,            color: 'text-yellow-600',  bg: 'bg-yellow-50' },
}

type NotifToggle = {
  key: NotificationType
  label: string
  description: string
}

const ACTIVITY_TOGGLES: NotifToggle[] = [
  { key: 'comment_on_post', label: 'Comments on my posts', description: 'When someone comments on a post you own' },
  { key: 'comment_reply', label: 'Replies to my comments', description: 'When someone replies to your comment' },
  { key: 'mention', label: 'Mentions', description: 'When someone @mentions you in a comment' },
  { key: 'approval_pending', label: 'Approval requests', description: 'When a post is submitted for review' },
  { key: 'approval_done', label: 'Approvals', description: 'When your post is approved' },
  { key: 'changes_requested', label: 'Changes requested', description: 'When changes are requested on your post' },
]

const ALERT_TOGGLES: NotifToggle[] = [
  { key: 'performance_milestone', label: 'Performance milestones', description: 'When a post reaches good or excellent engagement' },
  { key: 'deadline_warning', label: 'Deadline warnings', description: 'When a post is due soon but not ready' },
  { key: 'content_gap', label: 'Content gap alerts', description: 'When a content pillar has no recent posts' },
  { key: 'engagement_spike', label: 'Engagement spikes', description: 'When a post gets an unusual engagement spike' },
]

type Props = {
  userId: string
  prefs: NotificationPrefs
  onUpdate: (prefs: NotificationPrefs) => void
}

export function NotificationPreferences({ userId, prefs, onUpdate }: Props) {
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const isEnabled = (key: NotificationType | 'mute_all') => {
    if (key === 'mute_all') return prefs.mute_all === true
    // Default to enabled (true) if not explicitly set
    return prefs[key] !== false
  }

  const muteAll = prefs.mute_all === true

  const handleToggle = async (key: NotificationType | 'mute_all') => {
    const updated: NotificationPrefs = { ...prefs }

    if (key === 'mute_all') {
      updated.mute_all = !muteAll
    } else {
      // Toggle: if currently enabled (default true), set to false; if false, remove key (back to default)
      updated[key] = prefs[key] === false ? undefined : false
    }

    setSaving(true)
    setMessage(null)

    const { error } = await supabase
      .from('profiles')
      .update({ notification_prefs: updated })
      .eq('id', userId)

    setSaving(false)

    if (error) {
      setMessage({ type: 'error', text: 'Failed to save preferences.' })
      return
    }

    onUpdate(updated)
    setMessage({ type: 'success', text: 'Preferences saved.' })
    setTimeout(() => setMessage(null), 2000)
  }

  const renderToggle = (toggle: NotifToggle) => {
    const enabled = isEnabled(toggle.key) && !muteAll
    const disabled = muteAll
    const { Icon, color, bg } = ICON_MAP[toggle.key]

    return (
      <div
        key={toggle.key}
        className={cn(
          'group flex items-center gap-3 px-3 py-3 -mx-3 rounded-lg transition-colors duration-200',
          disabled ? 'opacity-50' : 'hover:bg-gray-50/80',
        )}
      >
        <div className={cn(
          'flex-shrink-0 h-8 w-8 rounded-lg flex items-center justify-center transition-colors duration-200',
          disabled ? 'bg-gray-100' : bg,
        )}>
          <Icon className={cn('h-4 w-4', disabled ? 'text-gray-400' : color)} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-900">{toggle.label}</p>
          <p className="text-xs text-gray-500 mt-0.5">{toggle.description}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={disabled || saving}
          onClick={() => handleToggle(toggle.key)}
          className={cn(
            'relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2',
            enabled
              ? 'bg-primary-500 border-primary-500 focus:ring-primary-400/40 shadow-[0_0_8px_rgba(59,130,246,0.3)]'
              : 'bg-gray-200 border-gray-300 focus:ring-gray-300/40',
            (disabled || saving) && 'opacity-50 cursor-not-allowed',
          )}
        >
          <span
            className={cn(
              'pointer-events-none inline-block h-[22px] w-[22px] rounded-full bg-white transition-transform duration-200 ease-in-out',
              'shadow-[0_1px_3px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.9)]',
              enabled ? 'translate-x-5' : 'translate-x-0.5',
            )}
          />
        </button>
      </div>
    )
  }

  return (
    <section className={cn(cardBase, 'p-6')}>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-primary-500 to-primary-700" />
        <div className="p-2 bg-primary-50 rounded-lg">
          <Bell className="h-5 w-5 text-primary-600" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-gray-900">Notification Preferences</h2>
          <p className="text-sm text-gray-500">Choose which notifications you receive</p>
        </div>
        {saving && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
      </div>

      {/* Mute All Toggle */}
      <div className={cn(
        'flex items-center justify-between p-4 mb-6 rounded-xl border transition-colors duration-200',
        muteAll
          ? 'border-red-200 bg-red-50/60'
          : 'border-amber-200/60 bg-amber-50/30 hover:bg-amber-50/50',
      )}>
        <div className="flex items-center gap-3">
          <div className={cn(
            'h-9 w-9 rounded-lg flex items-center justify-center',
            muteAll ? 'bg-red-100' : 'bg-amber-100/80',
          )}>
            <BellOff className={cn('h-[18px] w-[18px]', muteAll ? 'text-red-600' : 'text-amber-600')} />
          </div>
          <div>
            <p className={cn(
              'text-sm font-semibold',
              muteAll ? 'text-red-900' : 'text-gray-900',
            )}>Mute all notifications</p>
            <p className={cn(
              'text-xs mt-0.5',
              muteAll ? 'text-red-600/80' : 'text-amber-700/70',
            )}>Temporarily silence all notifications</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={muteAll}
          disabled={saving}
          onClick={() => handleToggle('mute_all')}
          className={cn(
            'relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2',
            muteAll
              ? 'bg-red-500 border-red-500 focus:ring-red-400/40 shadow-[0_0_8px_rgba(239,68,68,0.3)]'
              : 'bg-gray-200 border-gray-300 focus:ring-gray-300/40',
            saving && 'opacity-50 cursor-not-allowed',
          )}
        >
          <span
            className={cn(
              'pointer-events-none inline-block h-[22px] w-[22px] rounded-full bg-white transition-transform duration-200 ease-in-out',
              'shadow-[0_1px_3px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.9)]',
              muteAll ? 'translate-x-5' : 'translate-x-0.5',
            )}
          />
        </button>
      </div>

      {/* Activity Group */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-3 mt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 bg-gray-100/80 px-2.5 py-1 rounded-md">
            Activity
          </span>
          <div className="flex-1 h-px bg-gray-100" />
        </div>
        <div className="space-y-0.5">
          {ACTIVITY_TOGGLES.map(renderToggle)}
        </div>
      </div>

      {/* Alerts Group */}
      <div>
        <div className="flex items-center gap-2 mb-3 mt-5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 bg-gray-100/80 px-2.5 py-1 rounded-md">
            Alerts
          </span>
          <div className="flex-1 h-px bg-gray-100" />
        </div>
        <div className="space-y-0.5">
          {ALERT_TOGGLES.map(renderToggle)}
        </div>
      </div>

      {/* Status Message */}
      {message && (
        <div className={`flex items-center gap-2 p-3 rounded-lg mt-4 ${
          message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <span className="text-sm">{message.text}</span>
        </div>
      )}
    </section>
  )
}
