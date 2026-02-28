// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useMemo } from 'react'
import {
  Compass,
  Plus,
  Pencil,
  Archive,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { cn, cardBase } from '@/lib/utils'
import type {
  ContentPillar,
  PostType,
  GrowthLoopStage,
  LeadMagnet,
  CTATypeRecord,
  TargetAudience,
  StrategyCategoryConfig,
} from '@/lib/types'

// ─── Field definitions per category ───

type FieldDef = {
  key: string
  label: string
  type: 'text' | 'textarea' | 'select' | 'color'
  required?: boolean
  placeholder?: string
  options?: { value: string; label: string }[]
}

const CATEGORY_FIELDS: Record<string, FieldDef[]> = {
  content_pillars: [
    { key: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g., Thought Leadership' },
    { key: 'description', label: 'Description', type: 'textarea', placeholder: 'What this pillar covers...' },
    { key: 'color', label: 'Color', type: 'color', placeholder: '#10B981' },
  ],
  post_types: [
    { key: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g., Storytelling' },
    { key: 'description', label: 'Description', type: 'textarea', placeholder: 'When to use this type...' },
    { key: 'structure_template', label: 'Structure Template', type: 'textarea', placeholder: 'Hook → Story → Lesson → CTA' },
  ],
  growth_loop_stages: [
    { key: 'stage_name', label: 'Stage Name', type: 'text', required: true, placeholder: 'e.g., Attract' },
    { key: 'alyra_translation', label: 'Translation', type: 'text', required: true, placeholder: 'What this means for content' },
    { key: 'cadence', label: 'Cadence', type: 'text', placeholder: 'e.g., 2x/week' },
    { key: 'primary_kpi', label: 'Primary KPI', type: 'text', placeholder: 'e.g., Impressions' },
    { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Stage details...' },
  ],
  cta_types: [
    { key: 'name', label: 'Key', type: 'text', required: true, placeholder: 'e.g., Webinar' },
    { key: 'label', label: 'Label', type: 'text', required: true, placeholder: 'Display label' },
    { key: 'description', label: 'Description', type: 'textarea', placeholder: 'When to use this CTA...' },
    { key: 'example_copy', label: 'Example Copy', type: 'textarea', placeholder: 'e.g., Register for our free webinar...' },
    { key: 'best_for', label: 'Best For', type: 'text', placeholder: 'e.g., Event promotion, list building' },
  ],
  lead_magnets: [
    { key: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g., SEO Checklist' },
    {
      key: 'format',
      label: 'Format',
      type: 'select',
      options: [
        { value: 'PDF', label: 'PDF' },
        { value: 'Video', label: 'Video' },
        { value: 'Template', label: 'Template' },
        { value: 'Checklist', label: 'Checklist' },
        { value: 'Other', label: 'Other' },
      ],
    },
    { key: 'target_persona', label: 'Target Persona', type: 'text', placeholder: 'Who this is for...' },
    { key: 'promise', label: 'Promise', type: 'textarea', placeholder: 'What the reader will get...' },
    { key: 'cta_copy', label: 'CTA Copy', type: 'text', placeholder: 'e.g., Download the free guide' },
    { key: 'landing_page_url', label: 'Landing Page URL', type: 'text', placeholder: 'https://...' },
  ],
  target_audiences: [
    { key: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g., SaaS Founders' },
    { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Who this audience is...' },
  ],
}

// ─── Helpers ───

function getItemName(item: Record<string, unknown>, categoryKey: string): string {
  if (categoryKey === 'growth_loop_stages') return (item.stage_name as string) || ''
  return (item.name as string) || ''
}

function getItemActive(item: Record<string, unknown>, categoryKey: string): boolean {
  if (categoryKey === 'lead_magnets') return (item.status as string) !== 'Retired'
  return (item.is_active as boolean) ?? true
}

function getItemId(item: Record<string, unknown>): number | string {
  return item.id as number | string
}

// ─── Props ───

type StrategyTable =
  | 'content_pillars'
  | 'post_types'
  | 'growth_loop_stages'
  | 'cta_types'
  | 'lead_magnets'
  | 'target_audiences'

interface StrategySettingsProps {
  contentPillars: ContentPillar[]
  postTypes: PostType[]
  growthLoopStages: GrowthLoopStage[]
  ctaTypes: CTATypeRecord[]
  leadMagnets: LeadMagnet[]
  targetAudiences: TargetAudience[]
  categoryConfig: StrategyCategoryConfig[]
  loading: boolean
  onAddItem: (table: StrategyTable, data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
  onUpdateItem: (table: StrategyTable, id: number | string, updates: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
  onArchiveItem: (table: StrategyTable, id: number | string) => Promise<{ success: boolean; error?: string }>
  onRestoreItem: (table: StrategyTable, id: number | string) => Promise<{ success: boolean; error?: string }>
  onReorderItems: (table: StrategyTable, orderedIds: (number | string)[]) => Promise<{ success: boolean; error?: string }>
  onUpdateCategoryVisibility: (categoryKey: string, isVisible: boolean) => Promise<{ success: boolean; error?: string }>
}

// ─── Category Panel ───

function CategoryPanel({
  categoryKey,
  config,
  items,
  onAdd,
  onUpdate,
  onArchive,
  onRestore,
  onReorder,
  onToggleVisibility,
}: {
  categoryKey: StrategyTable
  config: StrategyCategoryConfig | undefined
  items: Record<string, unknown>[]
  onAdd: (data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
  onUpdate: (id: number | string, updates: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
  onArchive: (id: number | string) => Promise<{ success: boolean; error?: string }>
  onRestore: (id: number | string) => Promise<{ success: boolean; error?: string }>
  onReorder: (orderedIds: (number | string)[]) => Promise<{ success: boolean; error?: string }>
  onToggleVisibility: () => Promise<{ success: boolean; error?: string }>
}) {
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState<number | string | null>(null)
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [formData, setFormData] = useState<Record<string, string>>({})

  const fields = CATEGORY_FIELDS[categoryKey] || []
  const isVisible = config?.is_visible ?? true

  const activeItems = items.filter(item => getItemActive(item, categoryKey))
  const archivedItems = items.filter(item => !getItemActive(item, categoryKey))

  const label = config?.label || categoryKey

  const openCreate = () => {
    setCreating(true)
    setEditing(null)
    setFormData({})
    setMessage(null)
  }

  const openEdit = (item: Record<string, unknown>) => {
    setCreating(false)
    setEditing(getItemId(item))
    const data: Record<string, string> = {}
    for (const field of fields) {
      data[field.key] = (item[field.key] as string) ?? ''
    }
    setFormData(data)
    setMessage(null)
  }

  const closeForm = () => {
    setCreating(false)
    setEditing(null)
    setFormData({})
    setMessage(null)
  }

  const handleFieldChange = (key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }))
  }

  const handleSave = async () => {
    const requiredFields = fields.filter(f => f.required)
    for (const f of requiredFields) {
      if (!formData[f.key]?.trim()) {
        setMessage({ type: 'error', text: `${f.label} is required` })
        return
      }
    }

    setSaving(true)
    setMessage(null)

    const payload: Record<string, unknown> = {}
    for (const field of fields) {
      payload[field.key] = formData[field.key]?.trim() || null
    }

    let result: { success: boolean; error?: string }
    if (creating) {
      // Set initial sort_order to be after existing items
      payload.sort_order = activeItems.length + archivedItems.length + 1
      result = await onAdd(payload)
    } else if (editing !== null) {
      result = await onUpdate(editing, payload)
    } else {
      result = { success: false, error: 'Invalid state' }
    }

    setSaving(false)

    if (result.success) {
      setMessage({ type: 'success', text: creating ? 'Item added' : 'Item updated' })
      closeForm()
    } else {
      setMessage({ type: 'error', text: result.error || 'Something went wrong' })
    }
  }

  const handleArchive = async (id: number | string) => {
    setSaving(true)
    const result = await onArchive(id)
    setSaving(false)
    if (!result.success) {
      setMessage({ type: 'error', text: result.error || 'Failed to archive' })
    }
  }

  const handleRestore = async (id: number | string) => {
    setSaving(true)
    const result = await onRestore(id)
    setSaving(false)
    if (!result.success) {
      setMessage({ type: 'error', text: result.error || 'Failed to restore' })
    }
  }

  const handleMoveUp = async (index: number) => {
    if (index === 0) return
    const ids = activeItems.map(item => getItemId(item))
    ;[ids[index - 1], ids[index]] = [ids[index], ids[index - 1]]
    setSaving(true)
    await onReorder(ids)
    setSaving(false)
  }

  const handleMoveDown = async (index: number) => {
    if (index >= activeItems.length - 1) return
    const ids = activeItems.map(item => getItemId(item))
    ;[ids[index], ids[index + 1]] = [ids[index + 1], ids[index]]
    setSaving(true)
    await onReorder(ids)
    setSaving(false)
  }

  const handleToggleVisibility = async () => {
    setSaving(true)
    await onToggleVisibility()
    setSaving(false)
  }

  const showForm = creating || editing !== null

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      {/* Header */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50/50 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-900">{label}</span>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
            {activeItems.length} active{archivedItems.length > 0 && `, ${archivedItems.length} archived`}
          </span>
          {!isVisible && (
            <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
              <EyeOff className="h-3 w-3" /> Hidden in editor
            </span>
          )}
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
      </button>

      {expanded && (
        <div className="px-4 py-3 border-t border-gray-100">
          {/* Toolbar */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={handleToggleVisibility}
              disabled={saving}
              className={cn(
                'flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md transition-colors',
                isVisible
                  ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                  : 'text-gray-500 bg-gray-100 hover:bg-gray-200'
              )}
            >
              {isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {isVisible ? 'Visible in editor' : 'Hidden from editor'}
            </button>
            <button
              type="button"
              onClick={openCreate}
              disabled={saving || showForm}
              className="flex items-center gap-1.5 text-xs text-primary-700 bg-primary-50 hover:bg-primary-100 px-2.5 py-1.5 rounded-md transition-colors disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>

          {/* Message */}
          {message && (
            <div className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-lg text-xs mb-3',
              message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            )}>
              {message.type === 'success' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
              {message.text}
            </div>
          )}

          {/* Add/Edit Form */}
          {showForm && (
            <div className="bg-gray-50/70 rounded-lg p-3 border border-gray-200 mb-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-700">
                  {creating ? `Add ${label}` : `Edit ${label}`}
                </span>
                <button type="button" onClick={closeForm} className="text-gray-400 hover:text-gray-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {fields.map(field => (
                  <div key={field.key} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
                    <label className="block text-xs text-gray-500 mb-1">
                      {field.label}
                      {field.required && <span className="text-red-400 ml-0.5">*</span>}
                    </label>
                    {field.type === 'textarea' ? (
                      <textarea
                        value={formData[field.key] || ''}
                        onChange={e => handleFieldChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        rows={2}
                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-md text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400"
                      />
                    ) : field.type === 'select' ? (
                      <select
                        value={formData[field.key] || ''}
                        onChange={e => handleFieldChange(field.key, e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-md text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400"
                      >
                        <option value="">Select...</option>
                        {field.options?.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : field.type === 'color' ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={formData[field.key] || '#10B981'}
                          onChange={e => handleFieldChange(field.key, e.target.value)}
                          className="h-8 w-8 rounded border border-gray-200 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={formData[field.key] || ''}
                          onChange={e => handleFieldChange(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-gray-200 rounded-md text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400"
                        />
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={formData[field.key] || ''}
                        onChange={e => handleFieldChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-md text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400"
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-white bg-primary-600 hover:bg-primary-700 rounded-md transition-colors disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3 w-3 animate-spin" />}
                  {creating ? 'Add' : 'Save'}
                </button>
              </div>
            </div>
          )}

          {/* Active Items */}
          {activeItems.length === 0 && !showForm && (
            <p className="text-xs text-gray-400 py-3 text-center">No items yet. Click "Add" to create one.</p>
          )}

          {activeItems.length > 0 && (
            <div className="space-y-1">
              {activeItems.map((item, index) => {
                const id = getItemId(item)
                const name = getItemName(item, categoryKey)
                const isEditing = editing === id

                return (
                  <div
                    key={id}
                    className={cn(
                      'group flex items-center justify-between px-3 py-2 rounded-md transition-colors',
                      isEditing ? 'bg-primary-50/50' : 'hover:bg-gray-50'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {categoryKey === 'content_pillars' && (item as ContentPillar).color && (
                        <span
                          className="h-3 w-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: (item as ContentPillar).color || undefined }}
                        />
                      )}
                      <span className="text-sm text-gray-800 truncate">{name}</span>
                      {(() => {
                        const desc = (item as Record<string, unknown>).description
                        if (typeof desc === 'string' && desc) {
                          return (
                            <span className="text-xs text-gray-400 truncate hidden sm:inline">
                              — {desc}
                            </span>
                          )
                        }
                        return null
                      })()}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0 || saving}
                        className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveDown(index)}
                        disabled={index >= activeItems.length - 1 || saving}
                        className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        disabled={saving || showForm}
                        className="p-1 text-gray-400 hover:text-primary-600 disabled:opacity-30"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchive(id)}
                        disabled={saving}
                        className="p-1 text-gray-400 hover:text-amber-600 disabled:opacity-30"
                        title="Archive"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Archived Items */}
          {archivedItems.length > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-2">Archived ({archivedItems.length})</p>
              <div className="space-y-1">
                {archivedItems.map(item => {
                  const id = getItemId(item)
                  const name = getItemName(item, categoryKey)

                  return (
                    <div
                      key={id}
                      className="group flex items-center justify-between px-3 py-2 rounded-md text-gray-400 hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-sm line-through truncate">{name}</span>
                      <button
                        type="button"
                        onClick={() => handleRestore(id)}
                        disabled={saving}
                        className="flex items-center gap-1 text-xs text-gray-400 hover:text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-30"
                        title="Restore"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Restore
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main Component ───

export function StrategySettings({
  contentPillars,
  postTypes,
  growthLoopStages,
  ctaTypes,
  leadMagnets,
  targetAudiences,
  categoryConfig,
  loading,
  onAddItem,
  onUpdateItem,
  onArchiveItem,
  onRestoreItem,
  onReorderItems,
  onUpdateCategoryVisibility,
}: StrategySettingsProps) {
  const configMap = useMemo(() => {
    const map: Record<string, StrategyCategoryConfig> = {}
    for (const cfg of categoryConfig) {
      map[cfg.category_key] = cfg
    }
    return map
  }, [categoryConfig])

  // Sort categories by config sort_order
  const sortedCategories = useMemo(() => {
    const categories: {
      key: StrategyTable
      items: Record<string, unknown>[]
    }[] = [
      { key: 'content_pillars', items: contentPillars as unknown as Record<string, unknown>[] },
      { key: 'post_types', items: postTypes as unknown as Record<string, unknown>[] },
      { key: 'growth_loop_stages', items: growthLoopStages as unknown as Record<string, unknown>[] },
      { key: 'cta_types', items: ctaTypes as unknown as Record<string, unknown>[] },
      { key: 'lead_magnets', items: leadMagnets as unknown as Record<string, unknown>[] },
      { key: 'target_audiences', items: targetAudiences as unknown as Record<string, unknown>[] },
    ]

    return categories.sort((a, b) => {
      const aOrder = configMap[a.key]?.sort_order ?? 99
      const bOrder = configMap[b.key]?.sort_order ?? 99
      return aOrder - bOrder
    })
  }, [contentPillars, postTypes, growthLoopStages, ctaTypes, leadMagnets, targetAudiences, configMap])

  if (loading) {
    return (
      <div className={cn(cardBase, 'p-6')}>
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          <span className="text-sm text-gray-500">Loading strategy settings...</span>
        </div>
      </div>
    )
  }

  return (
    <div className={cn(cardBase, 'p-6 border-t-2 border-t-emerald-400/40')}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
        <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-emerald-50 ring-1 ring-emerald-100">
          <Compass className="h-4 w-4 text-emerald-600" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-gray-900 tracking-wide">Strategy Categories</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Manage the dropdown options available in the post editor. Toggle visibility to show or hide categories.
          </p>
        </div>
      </div>

      {/* Category Panels */}
      <div className="space-y-2">
        {sortedCategories.map(({ key, items }) => (
          <CategoryPanel
            key={key}
            categoryKey={key}
            config={configMap[key]}
            items={items}
            onAdd={data => onAddItem(key, data)}
            onUpdate={(id, updates) => onUpdateItem(key, id, updates)}
            onArchive={id => onArchiveItem(key, id)}
            onRestore={id => onRestoreItem(key, id)}
            onReorder={orderedIds => onReorderItems(key, orderedIds)}
            onToggleVisibility={() =>
              onUpdateCategoryVisibility(key, !(configMap[key]?.is_visible ?? true))
            }
          />
        ))}
      </div>
    </div>
  )
}
