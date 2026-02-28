// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { UserAvatar } from '@/components/common/UserAvatar'
import type { Profile } from '@/lib/types'

export type MentionEntry = { id: string; name: string }

interface MentionTextareaProps {
  value: string
  onChange: (value: string) => void
  onMentionSelect?: (member: MentionEntry) => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void
  placeholder?: string
  rows?: number
  className?: string
  disabled?: boolean
}

export function MentionTextarea({
  value,
  onChange,
  onMentionSelect,
  onKeyDown,
  placeholder,
  rows = 2,
  className,
  disabled,
}: MentionTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [teamMembers, setTeamMembers] = useState<Profile[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionStartIndex, setMentionStartIndex] = useState(-1)
  const [activeIndex, setActiveIndex] = useState(-1)

  // Fetch team members once on mount
  useEffect(() => {
    supabase
      .from('profiles')
      .select('*')
      .order('name')
      .then(({ data }) => {
        if (data) setTeamMembers(data as Profile[])
      })
  }, [])

  const filtered = teamMembers.filter((m) =>
    m.name.toLowerCase().includes(mentionQuery.toLowerCase()),
  )

  const closeDropdown = useCallback(() => {
    setShowDropdown(false)
    setMentionQuery('')
    setMentionStartIndex(-1)
    setActiveIndex(-1)
  }, [])

  const selectMember = useCallback(
    (member: Profile) => {
      const before = value.slice(0, mentionStartIndex)
      const cursorPos = textareaRef.current?.selectionStart ?? value.length
      const after = value.slice(cursorPos)
      const mention = `@${member.name} `
      const newValue = before + mention + after
      onChange(newValue)
      onMentionSelect?.({ id: member.id, name: member.name })
      closeDropdown()

      // Restore focus and cursor position after React re-render
      requestAnimationFrame(() => {
        const textarea = textareaRef.current
        if (textarea) {
          textarea.focus()
          const newCursorPos = before.length + mention.length
          textarea.setSelectionRange(newCursorPos, newCursorPos)
        }
      })
    },
    [value, mentionStartIndex, onChange, onMentionSelect, closeDropdown],
  )

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value
      const cursorPos = e.target.selectionStart
      onChange(newValue)

      // Check if we should open/update/close the mention dropdown
      if (showDropdown && mentionStartIndex >= 0) {
        // Cursor moved before the @ — close
        if (cursorPos <= mentionStartIndex) {
          closeDropdown()
          return
        }
        // Extract query text after @
        const query = newValue.slice(mentionStartIndex + 1, cursorPos)
        // Close if user typed a space with no match or deleted the @
        if (newValue[mentionStartIndex] !== '@') {
          closeDropdown()
          return
        }
        setMentionQuery(query)
        setActiveIndex(-1)
      } else {
        // Check if user just typed @
        if (cursorPos > 0 && newValue[cursorPos - 1] === '@') {
          // Only trigger if preceded by whitespace or start of string
          const charBefore = cursorPos >= 2 ? newValue[cursorPos - 2] : undefined
          if (charBefore === undefined || /\s/.test(charBefore)) {
            setMentionStartIndex(cursorPos - 1)
            setMentionQuery('')
            setShowDropdown(true)
            setActiveIndex(-1)
          }
        }
      }
    },
    [showDropdown, mentionStartIndex, onChange, closeDropdown],
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (showDropdown && filtered.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          e.stopPropagation()
          setActiveIndex((i) => (i < filtered.length - 1 ? i + 1 : 0))
          return
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault()
          e.stopPropagation()
          setActiveIndex((i) => (i > 0 ? i - 1 : filtered.length - 1))
          return
        }
        if (e.key === 'Enter' && activeIndex >= 0) {
          e.preventDefault()
          e.stopPropagation()
          selectMember(filtered[activeIndex])
          return
        }
      }
      if (showDropdown && e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeDropdown()
        return
      }

      // Forward all other key events to parent (e.g., Ctrl+Enter to submit)
      onKeyDown?.(e)
    },
    [showDropdown, filtered, activeIndex, selectMember, closeDropdown, onKeyDown],
  )

  // Scroll active item into view
  useEffect(() => {
    if (activeIndex >= 0 && dropdownRef.current) {
      const item = dropdownRef.current.children[activeIndex] as HTMLElement | undefined
      item?.scrollIntoView({ block: 'nearest' })
    }
  }, [activeIndex])

  return (
    <div className="relative flex-1">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        className={className}
      />

      {showDropdown && filtered.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute left-0 right-0 bottom-full mb-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-40 overflow-y-auto"
        >
          {filtered.map((member, i) => (
            <button
              key={member.id}
              type="button"
              onMouseDown={(e) => {
                // Prevent textarea blur
                e.preventDefault()
                selectMember(member)
              }}
              onMouseEnter={() => setActiveIndex(i)}
              className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50 transition-colors ${
                activeIndex === i ? 'bg-primary-50' : ''
              }`}
            >
              <UserAvatar profile={member} size="xs" />
              <span className="font-medium text-gray-900">{member.name}</span>
              <span className="text-xs text-gray-400 capitalize">
                {member.role?.name ?? 'Member'}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
