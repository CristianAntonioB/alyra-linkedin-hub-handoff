// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, FileText, Users, X } from 'lucide-react'
import { useSearch } from '@/hooks/useSearch'
import type { PostResult, LeadResult } from '@/hooks/useSearch'

type ResultItem =
  | { kind: 'post'; data: PostResult }
  | { kind: 'lead'; data: LeadResult }

export function SearchBar() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const { postResults, leadResults, loading } = useSearch(query)

  const items: ResultItem[] = [
    ...postResults.map((p) => ({ kind: 'post' as const, data: p })),
    ...leadResults.map((l) => ({ kind: 'lead' as const, data: l })),
  ]

  const hasQuery = query.trim().length > 0
  const showDropdown = open && hasQuery

  // Cmd+K / Ctrl+K global shortcut
  useEffect(() => {
    function handleGlobalKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(true)
        setTimeout(() => inputRef.current?.focus(), 0)
      }
    }
    document.addEventListener('keydown', handleGlobalKey)
    return () => document.removeEventListener('keydown', handleGlobalKey)
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
    setActiveIndex(-1)
    inputRef.current?.blur()
  }, [])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        close()
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open, close])

  const navigateToResult = useCallback(
    (item: ResultItem) => {
      if (item.kind === 'post') {
        navigate(`/posts/${item.data.id}`)
      } else {
        navigate(`/leads/${item.data.id}`)
      }
      close()
    },
    [navigate, close],
  )

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      close()
      return
    }
    if (!showDropdown || items.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i < items.length - 1 ? i + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i > 0 ? i - 1 : items.length - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault()
      navigateToResult(items[activeIndex])
    }
  }

  // Reset active index when results change
  useEffect(() => {
    setActiveIndex(-1)
  }, [postResults, leadResults])

  return (
    <div ref={containerRef} className="relative">
      {!open ? (
        <button
          onClick={() => { setOpen(true); setTimeout(() => inputRef.current?.focus(), 0) }}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-400
                     bg-gray-100/80 hover:bg-gray-100 border border-transparent
                     hover:border-gray-200/60 rounded-full
                     transition-all duration-200 cursor-pointer"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline text-xs">Search...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 ml-1
                          px-1.5 py-0.5 text-[10px] font-medium text-gray-400
                          bg-white/80 border border-gray-200/80 rounded-md">
            {navigator.platform.includes('Mac') ? '\u2318' : 'Ctrl'}K
          </kbd>
        </button>
      ) : (
        <div className="w-64 lg:w-72">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search posts & leads..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                if (!open) setOpen(true)
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={handleKeyDown}
              className="w-full pl-8 pr-8 py-1.5 text-sm bg-white border border-gray-200
                         rounded-full shadow-sm
                         focus:border-primary-300 focus:ring-2 focus:ring-primary-100
                         placeholder-gray-400 outline-none transition-all duration-200"
            />
            <button
              onClick={close}
              className="absolute right-2.5 top-1/2 -translate-y-1/2
                         p-0.5 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {showDropdown && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-gray-100 rounded-xl
                            shadow-card-elevated overflow-hidden z-50 max-h-80 overflow-y-auto">
              {loading ? (
                <div className="px-4 py-3 text-sm text-gray-500">Searching...</div>
              ) : items.length === 0 ? (
                <div className="px-4 py-3 text-sm text-gray-500">No matches found</div>
              ) : (
                <>
                  {postResults.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                        Posts
                      </div>
                      {postResults.map((post, i) => {
                        const idx = i
                        return (
                          <button
                            key={post.id}
                            onClick={() => navigateToResult({ kind: 'post', data: post })}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-left text-sm hover:bg-gray-50 transition-colors
                              ${activeIndex === idx ? 'bg-primary-50/60' : ''}`}
                          >
                            <FileText className="h-4 w-4 text-primary-500 shrink-0" />
                            <div className="min-w-0">
                              <div className="font-medium text-gray-900 truncate">{post.topic}</div>
                              {post.hook && (
                                <div className="text-xs text-gray-500 truncate">{post.hook}</div>
                              )}
                            </div>
                            <span className="ml-auto text-xs text-gray-400 shrink-0">{post.status}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {leadResults.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                        Leads
                      </div>
                      {leadResults.map((lead, i) => {
                        const idx = postResults.length + i
                        return (
                          <button
                            key={lead.id}
                            onClick={() => navigateToResult({ kind: 'lead', data: lead })}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-left text-sm hover:bg-gray-50 transition-colors
                              ${activeIndex === idx ? 'bg-primary-50/60' : ''}`}
                          >
                            <Users className="h-4 w-4 text-emerald-500 shrink-0" />
                            <div className="min-w-0">
                              <div className="font-medium text-gray-900 truncate">{lead.contact_name}</div>
                              {lead.contact_company && (
                                <div className="text-xs text-gray-500 truncate">{lead.contact_company}</div>
                              )}
                            </div>
                            <span className="ml-auto text-xs text-gray-400 shrink-0 capitalize">{lead.stage}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
