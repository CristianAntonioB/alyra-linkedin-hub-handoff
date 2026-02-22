import { User as UserIcon, Bell, Bot, Mic, Linkedin, Users, Palette, type LucideIcon } from 'lucide-react'
import type { AIProvider, UserRole } from '@/lib/types'

export const ROLES: { value: UserRole; label: string }[] = [
  { value: 'founder', label: 'Founder' },
  { value: 'content_lead', label: 'Content Lead' },
  { value: 'admin', label: 'Admin' },
]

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

export const ROLE_COLORS: Record<UserRole, string> = {
  admin: 'bg-purple-100 text-purple-700',
  founder: 'bg-amber-100 text-amber-700',
  content_lead: 'bg-blue-100 text-blue-700',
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
  { id: 'settings-voice', label: 'Voice Profile', icon: Mic, group: 'ai_content' },
  { id: 'settings-linkedin', label: 'LinkedIn', icon: Linkedin, group: 'integrations' },
  { id: 'settings-branding', label: 'Branding', icon: Palette, group: 'admin' },
  { id: 'settings-users', label: 'User Management', icon: Users, group: 'admin' },
]
