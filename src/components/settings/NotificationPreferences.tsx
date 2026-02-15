import { useState } from 'react'
import { Bell, BellOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cn, cardBase } from '@/lib/utils'
import type { NotificationPrefs, NotificationType } from '@/lib/types'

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

    return (
      <div
        key={toggle.key}
        className={`flex items-center justify-between py-3 ${disabled ? 'opacity-50' : ''}`}
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-900">{toggle.label}</p>
          <p className="text-xs text-gray-500">{toggle.description}</p>
        </div>
        <button
          type="button"
          disabled={disabled || saving}
          onClick={() => handleToggle(toggle.key)}
          className={`relative inline-flex h-7 w-14 flex-shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary/40 ${
            enabled ? 'bg-primary border-primary' : 'bg-gray-300 border-gray-400'
          } ${disabled || saving ? 'cursor-not-allowed' : ''}`}
        >
          <span
            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              enabled ? 'translate-x-7' : 'translate-x-0'
            }`}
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
      <div className="flex items-center justify-between p-3 mb-4 rounded-lg border border-gray-200 bg-gray-50">
        <div className="flex items-center gap-2">
          <BellOff className="h-4 w-4 text-gray-500" />
          <div>
            <p className="text-sm font-medium text-gray-900">Mute all notifications</p>
            <p className="text-xs text-gray-500">Temporarily silence all notifications</p>
          </div>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => handleToggle('mute_all')}
          className={`relative inline-flex h-7 w-14 flex-shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary/40 ${
            muteAll ? 'bg-red-500 border-red-500' : 'bg-gray-300 border-gray-400'
          } ${saving ? 'cursor-not-allowed' : ''}`}
        >
          <span
            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              muteAll ? 'translate-x-7' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Activity Group */}
      <div className="mb-4">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Activity</h3>
        <div className="divide-y divide-gray-100">
          {ACTIVITY_TOGGLES.map(renderToggle)}
        </div>
      </div>

      {/* Alerts Group */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Alerts</h3>
        <div className="divide-y divide-gray-100">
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
