// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Fragment, useState, useMemo } from 'react'
import { Navigate } from 'react-router-dom'
import { ChevronDown, ChevronRight, Shield } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { useAuditLog } from '@/hooks/useAuditLog'
import { useAuth } from '@/hooks/useAuth'
import type { AuditAction, AuditLogFilters } from '@/lib/types'
import { format } from 'date-fns'

const ACTION_STYLES: Record<AuditAction, string> = {
  INSERT: 'bg-green-100 text-green-700',
  UPDATE: 'bg-blue-100 text-blue-700',
  DELETE: 'bg-red-100 text-red-700',
}

const TABLE_OPTIONS = ['posts', 'profiles', 'conversations']

export function AuditLog() {
  const { canAccessSettings } = useAuth()
  const [page, setPage] = useState(0)
  const [tableFilter, setTableFilter] = useState<string>('')
  const [actionFilter, setActionFilter] = useState<AuditAction | ''>('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filters: AuditLogFilters = useMemo(() => ({
    tableName: tableFilter || null,
    action: (actionFilter as AuditAction) || null,
    dateFrom: dateFrom || null,
    dateTo: dateTo || null,
  }), [tableFilter, actionFilter, dateFrom, dateTo])

  const { entries, loading, error, hasMore } = useAuditLog(filters, page)

  const resetPage = () => setPage(0)

  if (!canAccessSettings) return <Navigate to="/" replace />

  return (
    <PageContainer
      title="Audit Log"
      subtitle="Track all changes across posts, profiles, and leads"
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Table</label>
              <select
                value={tableFilter}
                onChange={(e) => { setTableFilter(e.target.value); resetPage() }}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">All tables</option>
                {TABLE_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Action</label>
              <select
                value={actionFilter}
                onChange={(e) => { setActionFilter(e.target.value as AuditAction | ''); resetPage() }}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">All actions</option>
                <option value="INSERT">Insert</option>
                <option value="UPDATE">Update</option>
                <option value="DELETE">Delete</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); resetPage() }}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); resetPage() }}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <button
              onClick={() => {
                setTableFilter('')
                setActionFilter('')
                setDateFrom('')
                setDateTo('')
                resetPage()
              }}
              className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block h-6 w-6 animate-spin border-2 border-primary-500 border-t-transparent rounded-full" />
            </div>
          ) : error ? (
            <div className="p-6 text-sm text-red-600">{error}</div>
          ) : entries.length === 0 ? (
            <div className="p-8 text-center">
              <Shield className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No audit entries match these filters.</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="w-8 px-4 py-3" />
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Time</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Actor</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Action</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Table</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Entity</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const isExpanded = expandedId === entry.id
                  return (
                    <Fragment key={entry.id}>
                      <tr
                        className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                        onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                      >
                        <td className="px-4 py-3 text-gray-400">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                          {format(new Date(entry.created_at), 'MMM d, yyyy h:mm a')}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {entry.actor?.name ?? 'System'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${ACTION_STYLES[entry.action]}`}>
                            {entry.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-gray-700">{entry.table_name}</td>
                        <td className="px-4 py-3 text-sm font-mono text-gray-500 truncate max-w-xs">
                          {entry.entity_id.slice(0, 8)}…
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${entry.id}-detail`} className="bg-gray-50">
                          <td colSpan={6} className="px-4 py-3">
                            <div className="grid grid-cols-2 gap-4">
                              {entry.old_data && (
                                <div>
                                  <p className="text-xs font-semibold text-gray-500 mb-1">Before</p>
                                  <pre className="text-xs text-gray-600 bg-white border border-gray-200 rounded p-3 overflow-auto max-h-48 whitespace-pre-wrap">
                                    {JSON.stringify(entry.old_data, null, 2)}
                                  </pre>
                                </div>
                              )}
                              {entry.new_data && (
                                <div>
                                  <p className="text-xs font-semibold text-gray-500 mb-1">After</p>
                                  <pre className="text-xs text-gray-600 bg-white border border-gray-200 rounded p-3 overflow-auto max-h-48 whitespace-pre-wrap">
                                    {JSON.stringify(entry.new_data, null, 2)}
                                  </pre>
                                </div>
                              )}
                              {!entry.old_data && !entry.new_data && (
                                <p className="text-xs text-gray-400 col-span-2">No payload recorded.</p>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          )}

          {/* Pagination */}
          {(hasMore || page > 0) && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-xs text-gray-500">Page {page + 1}</span>
              <button
                disabled={!hasMore}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  )
}
