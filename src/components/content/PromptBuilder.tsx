// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Prompt Builder Component (Phase 5)
 *
 * Build prompts from templates by filling in variables.
 * Works manually (copy prompt) until AI is configured.
 */

import { useState, useMemo } from 'react'
import { Copy, Check, Sparkles, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { usePromptTemplates, usePromptCategories, buildPrompt, useAIConfig } from '@/hooks/useAI'
import type { PromptTemplate } from '@/lib/types'

interface PromptBuilderProps {
  defaultVariables?: Record<string, string>
  onGenerate?: (prompt: string) => void
}

const categoryLabels: Record<string, string> = {
  hook: 'Hook Generation',
  cta: 'CTA Generation',
  body: 'Post Body',
  repurpose: 'Repurpose',
}

export function PromptBuilder({ defaultVariables = {}, onGenerate }: PromptBuilderProps) {
  const { isConfigured } = useAIConfig()
  const { templates, loading } = usePromptTemplates({ isActive: true })
  usePromptCategories()

  const [selectedTemplate, setSelectedTemplate] = useState<PromptTemplate | null>(null)
  const [variables, setVariables] = useState<Record<string, string>>(defaultVariables)
  const [copied, setCopied] = useState(false)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['hook']))

  // Group templates by category
  const groupedTemplates = useMemo(() => {
    const groups: Record<string, PromptTemplate[]> = {}
    templates.forEach(t => {
      const cat = t.category || 'other'
      if (!groups[cat]) groups[cat] = []
      groups[cat].push(t)
    })
    return groups
  }, [templates])

  // Build the final prompt
  const builtPrompt = useMemo(() => {
    if (!selectedTemplate) return ''
    return buildPrompt(selectedTemplate, variables)
  }, [selectedTemplate, variables])

  // Check if all required variables are filled
  const allVariablesFilled = useMemo(() => {
    if (!selectedTemplate) return false
    return selectedTemplate.variables.every(v => variables[v]?.trim())
  }, [selectedTemplate, variables])

  const handleTemplateSelect = (template: PromptTemplate) => {
    setSelectedTemplate(template)
    // Initialize variables with defaults
    const newVars: Record<string, string> = {}
    template.variables.forEach(v => {
      newVars[v] = defaultVariables[v] || ''
    })
    setVariables(newVars)
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(builtPrompt)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev)
      if (next.has(category)) {
        next.delete(category)
      } else {
        next.add(category)
      }
      return next
    })
  }

  return (
    <div className="grid grid-cols-2 gap-6">
      {/* Template selector */}
      <div className="space-y-4">
        <h3 className="font-medium text-gray-900">Select Template</h3>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : (
          <div className="space-y-2">
            {Object.entries(groupedTemplates).map(([category, categoryTemplates]) => (
              <div key={category} className="border border-white/60 rounded-xl overflow-hidden bg-white/60 backdrop-blur-sm shadow-sm">
                <button
                  onClick={() => toggleCategory(category)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-white/50 hover:bg-white/80 transition-all duration-200"
                >
                  <span className="font-medium text-gray-700">
                    {categoryLabels[category] || category}
                  </span>
                  {expandedCategories.has(category) ? (
                    <ChevronUp className="h-4 w-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  )}
                </button>

                {expandedCategories.has(category) && (
                  <div className="p-2 space-y-1">
                    {categoryTemplates.map(template => (
                      <button
                        key={template.id}
                        onClick={() => handleTemplateSelect(template)}
                        className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                          selectedTemplate?.id === template.id
                            ? 'bg-gradient-brand-subtle text-primary-700 border border-primary-200'
                            : 'hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        <p className="font-medium text-sm">{template.name}</p>
                        {template.description && (
                          <p className="text-xs text-gray-500 mt-0.5">{template.description}</p>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Variable inputs and preview */}
      <div className="space-y-4">
        {selectedTemplate ? (
          <>
            <h3 className="font-medium text-gray-900">Fill Variables</h3>

            {/* Variable inputs */}
            <div className="space-y-3">
              {selectedTemplate.variables.map(variable => (
                <div key={variable}>
                  <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">
                    {variable.replace(/_/g, ' ')}
                  </label>
                  <input
                    type="text"
                    value={variables[variable] || ''}
                    onChange={e =>
                      setVariables(prev => ({ ...prev, [variable]: e.target.value }))
                    }
                    placeholder={`Enter ${variable.replace(/_/g, ' ')}...`}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              ))}
            </div>

            {/* Preview */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Preview</h4>
              <div className="p-4 bg-gradient-brand-subtle rounded-xl border border-primary-100 max-h-48 overflow-y-auto">
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{builtPrompt}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleCopy}
                disabled={!allVariablesFilled}
                className="flex items-center gap-2 px-4 py-2 bg-white/80 border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 shadow-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-green-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Prompt</span>
                  </>
                )}
              </button>

              {isConfigured ? (
                <button
                  onClick={() => onGenerate?.(builtPrompt)}
                  disabled={!allVariablesFilled}
                  className="flex items-center gap-2 px-4 py-2 text-white bg-gradient-brand rounded-xl shadow-sm hover:shadow-glow-brand hover:opacity-90 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Generate with AI</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 text-sm text-amber-600">
                  <AlertCircle className="h-4 w-4" />
                  <span>AI not configured - copy prompt to use externally</span>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <div className="rounded-2xl p-4 bg-gradient-brand-subtle mb-3">
              <Sparkles className="h-12 w-12 text-primary-300" />
            </div>
            <p>Select a template to get started</p>
          </div>
        )}
      </div>
    </div>
  )
}
