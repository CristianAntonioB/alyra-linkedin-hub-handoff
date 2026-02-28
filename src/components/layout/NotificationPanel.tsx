// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, MessageCircle, Clock, CheckCircle2, AlertCircle, X, TrendingUp, AlertTriangle, BarChart3, Zap, AtSign } from 'lucide-react'
import { useNotifications } from '@/hooks/useNotifications'
import type { Notification, NotificationType } from '@/lib/types'
import { formatDistanceToNow } from 'date-fns'

const ALERT_TYPES: NotificationType[] = [
  'performance_milestone', 'deadline_warning', 'content_gap', 'engagement_spike',
]

const FILTER_TABS: { key: 'all' | 'activity' | 'alerts'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'activity', label: 'Activity' },
  { key: 'alerts', label: 'Alerts' },
]

const ICON_MAP: Record<NotificationType, { Icon: typeof Bell; color: string; bg: string }> = {
  comment_on_post: { Icon: MessageCircle, color: 'text-blue-600', bg: 'bg-blue-50' },
  comment_reply: { Icon: MessageCircle, color: 'text-primary-600', bg: 'bg-primary-50' },
  mention: { Icon: AtSign, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  approval_pending: { Icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
  approval_done: { Icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
  changes_requested: { Icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' },
  performance_milestone: { Icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
  deadline_warning: { Icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
  content_gap: { Icon: BarChart3, color: 'text-purple-600', bg: 'bg-purple-50' },
  engagement_spike: { Icon: Zap, color: 'text-yellow-600', bg: 'bg-yellow-50' },
}

export function NotificationPanel() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | 'activity' | 'alerts'>('all')
  const navigate = useNavigate()
  const panelRef = useRef<HTMLDivElement>(null)

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'alerts') return ALERT_TYPES.includes(n.type)
    if (filter === 'activity') return !ALERT_TYPES.includes(n.type)
    return true
  })

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.is_read) markAsRead(notification.id)
    if (notification.entity_type === 'analytics') {
      navigate('/analytics')
    } else if (notification.entity_type === 'system') {
      navigate('/calendar')
    } else if (notification.entity_type === 'post') {
      navigate(`/posts/${notification.entity_id}`)
    }
    setOpen(false)
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100/80 transition-colors duration-150"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center
                           h-4 min-w-[16px] px-1 text-[10px] font-semibold text-white
                           bg-red-500 rounded-full ring-2 ring-white animate-scale-in">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-gray-100 rounded-2xl shadow-card-elevated z-50">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900">
              Notifications
              {unreadCount > 0 && (
                <span className="ml-2 text-xs font-normal text-primary-600">
                  {unreadCount} unread
                </span>
              )}
            </h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Filter tabs */}
          <div className="flex gap-1 px-4 py-2 border-b border-gray-100">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                  filter === tab.key
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notification list */}
          <div className="max-h-80 overflow-y-auto">
            {filteredNotifications.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-500 text-center">
                {filter === 'all' ? 'No notifications yet.' : `No ${filter} notifications.`}
              </p>
            ) : (
              filteredNotifications.map((notification) => {
                const { Icon, color, bg } = ICON_MAP[notification.type]
                return (
                  <button
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full text-left flex gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${
                      !notification.is_read ? 'bg-primary-50/40' : ''
                    }`}
                  >
                    <div className={`flex-shrink-0 h-8 w-8 rounded-full ${bg} flex items-center justify-center`}>
                      <Icon className={`h-4 w-4 ${color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${!notification.is_read ? 'font-medium text-gray-900' : 'text-gray-700'}`}>
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    {!notification.is_read && (
                      <div className="flex-shrink-0 h-2 w-2 mt-1 bg-primary-500 rounded-full" />
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
