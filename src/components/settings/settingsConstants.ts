// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { User as UserIcon, Bell, Bot, Mic, Linkedin, Users, Shield, Palette, BarChart3, Search, ShieldCheck, Compass, type LucideIcon } from 'lucide-react'
import type { AIProvider } from '@/lib/types'

export const PROVIDERS: { value: AIProvider; label: string; description: string }[] = [
  { value: 'openai', label: 'OpenAI', description: 'GPT-4.1, GPT-4.1 Mini, GPT-4o' },
  { value: 'anthropic', label: 'Anthropic', description: 'Claude 4.5 Haiku, Claude 4.6 Sonnet/Opus' },
  { value: 'none', label: 'Disabled', description: 'AI generation disabled' },
]

export const MODELS: Record<AIProvider, { value: string; label: string }[]> = {
  openai: [
    { value: 'gpt-4.1-mini', label: 'GPT-4.1 Mini (Recommended)' },
    { value: 'gpt-4.1-nano', label: 'GPT-4.1 Nano' },
    { value: 'gpt-4.1', label: 'GPT-4.1' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { value: 'gpt-4o', label: 'GPT-4o' },
  ],
  anthropic: [
    { value: 'claude-haiku-4-5-20251001', label: 'Claude 4.5 Haiku (Recommended)' },
    { value: 'claude-sonnet-4-6', label: 'Claude 4.6 Sonnet' },
    { value: 'claude-sonnet-4-5-20250929', label: 'Claude 4.5 Sonnet' },
    { value: 'claude-opus-4-6', label: 'Claude 4.6 Opus' },
  ],
  none: [],
}

// Human-readable labels for permission keys
export const PERMISSION_LABELS: Record<string, { label: string; group: string }> = {
  can_create_post: { label: 'Create posts', group: 'Content' },
  can_edit_post: { label: 'Edit posts', group: 'Content' },
  can_delete_post: { label: 'Delete posts', group: 'Content' },
  can_approve_post: { label: 'Approve posts', group: 'Content' },
  can_move_to_review: { label: 'Submit for review', group: 'Content' },
  can_publish_linkedin: { label: 'Publish to LinkedIn', group: 'LinkedIn' },
  can_schedule_linkedin: { label: 'Schedule to LinkedIn', group: 'LinkedIn' },
  can_manage_publishing_status: { label: 'Manage publishing status', group: 'LinkedIn' },
  can_use_ai_generation: { label: 'Use AI generation', group: 'AI' },
  can_configure_ai: { label: 'Configure AI settings', group: 'Admin' },
  can_manage_templates: { label: 'Manage templates', group: 'Admin' },
  can_view_ai_metrics: { label: 'View AI metrics', group: 'Admin' },
  can_view_all_users: { label: 'View all users', group: 'Admin' },
  can_manage_users: { label: 'Manage users & roles', group: 'Admin' },
  can_access_settings: { label: 'Access settings', group: 'Admin' },
  can_manage_branding: { label: 'Manage branding', group: 'Admin' },
  can_manage_strategy: { label: 'Manage strategy categories', group: 'Admin' },
}

// ─── Settings Navigation Sections ───

export type SettingsSection = {
  id: string
  label: string
  icon: LucideIcon
  group: 'personal' | 'ai_content' | 'integrations' | 'admin'
  status?: 'connected' | 'configured' | 'warning' | null
}

export const ALL_SECTIONS: SettingsSection[] = [
  { id: 'settings-profile', label: 'Profile', icon: UserIcon, group: 'personal' },
  { id: 'settings-notifications', label: 'Notifications', icon: Bell, group: 'personal' },
  { id: 'settings-ai', label: 'AI Configuration', icon: Bot, group: 'ai_content' },
  { id: 'settings-usage', label: 'AI Usage & Cost', icon: BarChart3, group: 'ai_content' },
  { id: 'settings-research', label: 'Web Research', icon: Search, group: 'ai_content' },
  { id: 'settings-voice', label: 'Voice Profile', icon: Mic, group: 'ai_content' },
  { id: 'settings-linkedin', label: 'LinkedIn', icon: Linkedin, group: 'integrations' },
  { id: 'settings-strategy', label: 'Strategy', icon: Compass, group: 'admin' },
  { id: 'settings-branding', label: 'Branding', icon: Palette, group: 'admin' },
  { id: 'settings-roles', label: 'Roles', icon: Shield, group: 'admin' },
  { id: 'settings-users', label: 'User Management', icon: Users, group: 'admin' },
  { id: 'settings-invitations', label: 'Approved Emails', icon: ShieldCheck, group: 'admin' },
]
